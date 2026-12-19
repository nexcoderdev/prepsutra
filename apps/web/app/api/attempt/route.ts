import { submitAttempt, type AnswerInput } from "@tk/db";
import { errMsg, json } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/attempt { mockId, anonId, answers: [{ qid, choice, timeMs, marked, visited }] } — scored on the server. */
export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "invalid JSON" }, 400);
  }
  const mockId = String(body.mockId ?? "");
  const anonId = String(body.anonId ?? "anon");
  if (!/^[a-z0-9]{8,40}$/i.test(mockId)) return json({ error: "bad mockId" }, 400);
  const answers: AnswerInput[] = Array.isArray(body.answers)
    ? (body.answers as unknown[]).slice(0, 600).map((a) => {
        const o = (a ?? {}) as Record<string, unknown>;
        const choice = o.choice === null || o.choice === undefined ? null : Number(o.choice);
        return {
          qid: String(o.qid ?? ""),
          choice: Number.isInteger(choice) ? (choice as number) : null,
          timeMs: Number(o.timeMs) || 0,
          marked: Boolean(o.marked),
          visited: Boolean(o.visited),
        };
      })
    : [];
  try {
    const r = await submitAttempt(mockId, anonId, answers);
    if (!r) return json({ error: "mock not found" }, 404);
    return json(r);
  } catch (err) {
    console.error("[attempt]", errMsg(err));
    return json({ error: "could not save attempt, please retry" }, 503);
  }
}
