import { reportQuestion } from "@tk/db";
import { errMsg, json } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/report { questionId, reason, note?, anonId, mockId? } — one report per question per device; 2 reports hide it. */
export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "invalid JSON" }, 400);
  }
  const questionId = String(body.questionId ?? "");
  if (!/^[a-z0-9]{8,40}$/i.test(questionId)) return json({ error: "bad questionId" }, 400);
  try {
    const r = await reportQuestion({
      questionId,
      anonId: String(body.anonId ?? "anon"),
      reason: String(body.reason ?? "other"),
      note: typeof body.note === "string" ? body.note : undefined,
      mockId: typeof body.mockId === "string" ? body.mockId : undefined,
    });
    if (!r.ok) return json({ error: r.error }, 404);
    return json(r);
  } catch (err) {
    console.error("[report]", errMsg(err));
    return json({ error: "could not save the report, please retry" }, 503);
  }
}
