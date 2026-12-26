import { submitAttempt, type AnswerInput } from "@tk/db";
import { ANON_RE, errMsg, ID_RE, json, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ANSWERS = 600;
const MAX_TIME_MS = 6 * 60 * 60 * 1000;

/** POST /api/attempt { mockId, anonId, answers: [{ qid, choice, timeMs, marked, visited }] } — scored on the server. */
export async function POST(req: Request) {
  const limited = rateLimit(req, "attempt", 20);
  if (limited) return limited;
  const body = await readJson(req, 256_000);
  if ("error" in body) return body.error;
  const { data } = body;
  const mockId = String(data.mockId ?? "");
  const anonRaw = String(data.anonId ?? "anon");
  if (!ID_RE.test(mockId)) return json({ error: "bad mockId" }, 400);
  if (!ANON_RE.test(anonRaw)) return json({ error: "bad anonId" }, 400);
  if (data.answers !== undefined && !Array.isArray(data.answers)) return json({ error: "answers must be an array" }, 400);
  const raw = (data.answers as unknown[] | undefined) ?? [];
  if (raw.length > MAX_ANSWERS) return json({ error: "too many answers" }, 400);
  const seen = new Set<string>();
  const answers: AnswerInput[] = [];
  for (const a of raw) {
    const o = (a ?? {}) as Record<string, unknown>;
    const qid = String(o.qid ?? "");
    if (!ID_RE.test(qid) || seen.has(qid)) continue;
    seen.add(qid);
    const c = o.choice === null || o.choice === undefined ? null : Number(o.choice);
    const t = Number(o.timeMs);
    answers.push({
      qid,
      choice: c !== null && Number.isInteger(c) && c >= 0 && c <= 9 ? c : null,
      timeMs: Number.isFinite(t) && t > 0 ? Math.min(t, MAX_TIME_MS) : 0,
      marked: o.marked === true,
      visited: o.visited === true,
    });
  }
  try {
    const r = await submitAttempt(mockId, anonRaw, answers);
    if (!r) return json({ error: "mock not found" }, 404);
    return json(r);
  } catch (err) {
    console.error("[attempt]", errMsg(err));
    return json({ error: "could not save attempt, please retry" }, 503);
  }
}
