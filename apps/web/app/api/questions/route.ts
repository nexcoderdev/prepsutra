import { getQuestionsFullForAnon } from "@tk/db";
import { ANON_RE, errMsg, ID_RE, json } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/questions?ids=a,b,c&anon=<anonId> — full questions with answers and solutions (bookmarks page). Max 100 ids.
 * Answers are only returned for questions that were in a mock this device has already SUBMITTED, so the endpoint
 * cannot be used to read the key of a test that is still running.
 */
export async function GET(req: Request) {
  const limited = rateLimit(req, "questions", 60);
  if (limited) return limited;
  const sp = new URL(req.url).searchParams;
  const ids = (sp.get("ids") ?? "")
    .slice(0, 4200)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => ID_RE.test(s))
    .slice(0, 100);
  const anon = sp.get("anon") ?? "";
  if (ids.length === 0) return json({ items: [] });
  if (!ANON_RE.test(anon)) return json({ error: "anon is required" }, 400);
  try {
    const rows = await getQuestionsFullForAnon(ids, anon);
    return json({ items: rows.map(({ attemptCount, correctCount, totalTimeSec, timedCount, ...q }) => ({ ...q, stats: { attemptCount, correctCount, totalTimeSec, timedCount } })) });
  } catch (err) {
    console.error("[questions]", errMsg(err));
    return json({ error: "database unavailable, please retry" }, 503);
  }
}
