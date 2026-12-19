import { getQuestionsFull } from "@tk/db";
import { errMsg, json } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/questions?ids=a,b,c — full questions with solutions (used by the bookmarks page). Max 100 ids. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9]{8,40}$/i.test(s))
    .slice(0, 100);
  if (ids.length === 0) return json({ items: [] });
  try {
    const rows = await getQuestionsFull(ids);
    return json({ items: rows.map(({ attemptCount, correctCount, totalTimeSec, timedCount, ...q }) => ({ ...q, stats: { attemptCount, correctCount, totalTimeSec, timedCount } })) });
  } catch (err) {
    return json({ error: errMsg(err) }, 503);
  }
}
