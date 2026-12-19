import { aiConfigured, nextExamBatch, syncExams, topUpExams } from "@tk/db";
import { checkCronAuth, errorMessage, json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GitHub Actions (every 6 h, .github/workflows/video-topics.yml job "mock-topup"):
 *   curl -H "Authorization: Bearer $CRON_SECRET" "https://<admin>/api/cron/mock-topup?exams=4"
 * Keeps every exam's bank above its per-topic threshold. Rotates through exams so all are covered over a few runs.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  if (!aiConfigured()) return json({ ok: true, skipped: "AI_WORKER_URL / AI_WORKER_KEY not configured on the admin project" });
  try {
    const url = new URL(req.url);
    const n = Math.min(10, Math.max(1, Number(url.searchParams.get("exams")) || 4));
    const only = url.searchParams.get("exam");
    await syncExams();
    const slugs = only ? [only] : await nextExamBatch(n);
    const stats = await topUpExams(slugs, { budgetMs: 250_000, maxCalls: 24, perCall: 8 });
    return json({ ok: true, stats });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
