import { aiConfigured, cleanBank, dailyNeuronBudget, neuronsUsedToday, syncExams, topUpBank } from "@tk/db";
import { checkCronAuth, errorMessage, json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Runs per UTC day of the GitHub workflow (every 3 h) — the daily neuron budget is spread across them. */
const RUNS_PER_DAY = 8;

/**
 * GitHub Actions (every 3 h, .github/workflows/video-topics.yml job "mock-topup"):
 *   curl -H "Authorization: Bearer $CRON_SECRET" "https://<admin>/api/cron/mock-topup"
 * 1. cleans the bank (hides questions that need a figure / look cut off / have broken math),
 * 2. generates questions for the topics that are shortest across ALL exams (popular exams first),
 *    3 Worker calls in parallel, within this run's share of the Workers AI daily neuron budget.
 * Optional: ?exam=<slug> to top up one exam only, ?calls=N to cap Worker calls, ?clean=0 to skip cleaning.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  try {
    const url = new URL(req.url);
    await syncExams();
    const clean = url.searchParams.get("clean") === "0" ? null : await cleanBank({ budgetMs: 60_000 });
    if (!aiConfigured()) return json({ ok: true, clean, skipped: "AI_WORKER_URL / AI_WORKER_KEY not configured on the admin project" });
    const only = url.searchParams.get("exam");
    const calls = Math.min(40, Math.max(1, Number(url.searchParams.get("calls")) || 24));
    const budget = dailyNeuronBudget();
    const used = await neuronsUsedToday();
    const runsLeft = Math.max(1, Math.ceil(((24 - new Date().getUTCHours()) / 24) * RUNS_PER_DAY));
    const runNeurons = Math.max(600, Math.ceil((budget * 0.8 - used) / runsLeft));
    const stats = await topUpBank({ budgetMs: 220_000, maxCalls: calls, perCall: 5, concurrency: 3, runNeurons, slugs: only ? [only] : undefined });
    console.log("[mock-topup]", JSON.stringify({ neurons: stats.neurons, neuronsToday: stats.neuronsToday, inserted: stats.inserted, stoppedBy: stats.stoppedBy }));
    return json({ ok: true, clean, runNeurons, stats });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
