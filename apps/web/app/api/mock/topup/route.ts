import { acquireThrottle, aiConfigured, getExam, topUpExams } from "@tk/db";
import { errMsg, json, readBody } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/mock/topup { exam } — called in the background when someone starts a mock.
 * Tops up the bank with a couple of AI batches for the exam's thinnest topics.
 * Throttled to once per 10 minutes per exam; a no-op when the AI Worker env is not configured.
 */
export async function POST(req: Request) {
  const { data } = await readBody(req);
  const exam = getExam(String(data.exam ?? ""));
  if (!exam) return json({ ok: false, error: "unknown exam" }, 400);
  if (!aiConfigured()) return json({ ok: false, skipped: "ai-not-configured" });
  try {
    if (!(await acquireThrottle(`topup:${exam.slug}`, 10))) return json({ ok: true, skipped: "throttled" });
    const stats = await topUpExams([exam.slug], { budgetMs: 50_000, maxCalls: 2, perCall: 6 });
    return json({ ok: true, inserted: stats.inserted, calls: stats.calls, errors: stats.errors.length });
  } catch (err) {
    return json({ ok: false, error: errMsg(err) }, 500);
  }
}
