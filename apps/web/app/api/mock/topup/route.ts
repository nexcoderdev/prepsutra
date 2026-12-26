import { acquireThrottle, getExam, topUpBank } from "@tk/db";
import { errMsg, json, readBody } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/mock/topup { exam } — called in the background when someone starts a mock.
 * Tops up the bank with a couple of AI batches for the exam's thinnest topics.
 * Throttled to once per 10 minutes per exam; a no-op when the AI Worker env is not configured.
 */
export async function POST(req: Request) {
  const limited = rateLimit(req, "mock-topup", 6);
  if (limited) return limited;
  const { data } = await readBody(req, 4096);
  const exam = getExam(String(data.exam ?? "").slice(0, 60));
  if (!exam) return json({ ok: false, error: "unknown exam" }, 400);
  try {
    if (!(await acquireThrottle(`topup:${exam.slug}`, 10))) return json({ ok: true, skipped: "throttled" });
    const stats = await topUpBank({ budgetMs: 55_000, maxCalls: 2, perCall: 5, concurrency: 2, slugs: [exam.slug], runNeurons: 1200, neuronShare: 0.7, genMax: 400 });
    return json({ ok: true, generatedSeed: stats.gen?.inserted ?? 0, genFallback: stats.genFallback ?? 0, aiBlockedUntil: stats.aiBlockedUntil ?? null, inserted: stats.inserted, calls: stats.calls, neurons: stats.neurons, errors: stats.errors.length, stoppedBy: stats.stoppedBy });
  } catch (err) {
    console.error("[mock/topup]", errMsg(err));
    return json({ ok: false, error: "top-up failed" }, 500);
  }
}
