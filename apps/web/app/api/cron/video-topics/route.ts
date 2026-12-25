import { runVideoTopics } from "@tk/db";
import { json } from "@/lib/api";
import { checkCronAuth, errorMessage, revalidateSite } from "@/lib/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GitHub Actions (daily, .github/workflows/video-topics.yml):
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://tayyarix.vercel.app/api/cron/video-topics
 * Reads the VideoChannel RSS feeds, extracts topics from new lesson titles via the AI Worker,
 * generates VIDEO_TOPIC questions and publishes "Trending" mocks. Without AI env it only records new videos.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  try {
    const stats = await runVideoTopics({ budgetMs: 250_000, maxTopics: 6 });
    const revalidate = stats.mocks > 0 ? revalidateSite() : { ok: true };
    return json({ ok: true, stats, revalidate });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
