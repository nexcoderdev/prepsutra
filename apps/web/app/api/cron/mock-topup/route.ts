import { cleanBank, dailyNeuronBudget, neuronsUsedToday, syncExams, topUpBank } from "@tk/db";
import { json } from "@/lib/api";
import { checkCronAuth, errorMessage } from "@/lib/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Runs per UTC day of the GitHub workflow (every 3 h) — the daily neuron budget is spread across them. */
const RUNS_PER_DAY = 8;

/**
 * GitHub Actions (every 3 h, .github/workflows/video-topics.yml job "mock-topup"):
 *   curl -H "Authorization: Bearer $CRON_SECRET" "https://tayyarix.vercel.app/api/cron/mock-topup"
 * 1. cleans the bank (hides questions that need a figure / look cut off / have broken math),
 * 2. generates questions for the topics that are shortest across ALL exams (popular exams first),
 *    3 Worker calls in parallel, within this run's share of the Workers AI daily neuron budget.
 * 0. seeds procedural (GEN) questions — computed answers + generated figures — so every full mock can fill without AI,
 * Optional: ?exam=<slug> to top up one exam only, ?calls=N to cap Worker calls, ?clean=0 to skip cleaning,
 *           ?gen=N max new generated questions (default 1500, 0 = skip), ?ai=0 to skip Workers AI.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  try {
    const url = new URL(req.url);
    await syncExams();
    const clean = url.searchParams.get("clean") === "0" ? null : await cleanBank({ budgetMs: 60_000 });
    const only = url.searchParams.get("exam");
    const calls = Math.min(40, Math.max(1, Number(url.searchParams.get("calls")) || 24));
    const budget = dailyNeuronBudget();
    const used = await neuronsUsedToday();
    const runsLeft = Math.max(1, Math.ceil(((24 - new Date().getUTCHours()) / 24) * RUNS_PER_DAY));
    const runNeurons = Math.max(600, Math.ceil((budget * 0.8 - used) / runsLeft));
    const genMax = url.searchParams.has("gen") ? Math.max(0, Number(url.searchParams.get("gen")) || 0) : 1500;
    const noAi = url.searchParams.get("ai") === "0";
    const stats = await topUpBank({ budgetMs: 220_000, maxCalls: noAi ? 0 : calls, perCall: 5, concurrency: 3, runNeurons, slugs: only ? [only] : undefined, gen: genMax > 0, genMax });
    console.log("[mock-topup]", JSON.stringify({ gen: stats.gen?.inserted, genFallback: stats.genFallback, aiBlockedUntil: stats.aiBlockedUntil, neurons: stats.neurons, neuronsToday: stats.neuronsToday, inserted: stats.inserted, stoppedBy: stats.stoppedBy }));
    return json({ ok: true, clean, runNeurons, stats });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
