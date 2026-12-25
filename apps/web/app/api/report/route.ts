import { reportQuestion, REPORT_REASONS } from "@tk/db";
import { ANON_RE, errMsg, ID_RE, json, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/report { questionId, reason, note?, anonId, mockId? } — one report per question per device; 2 reports hide it. */
export async function POST(req: Request) {
  // Reports hide questions, so they are limited hard per client (also per window across devices on one IP).
  const limited = rateLimit(req, "report", 10) ?? rateLimit(req, "report-hour", 40, 60 * 60_000);
  if (limited) return limited;
  const body = await readJson(req, 4096);
  if ("error" in body) return body.error;
  const { data } = body;
  const questionId = String(data.questionId ?? "");
  if (!ID_RE.test(questionId)) return json({ error: "bad questionId" }, 400);
  const anonId = String(data.anonId ?? "");
  if (!ANON_RE.test(anonId)) return json({ error: "bad anonId" }, 400);
  const reason = String(data.reason ?? "other");
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) return json({ error: "bad reason" }, 400);
  if (data.note !== undefined && typeof data.note !== "string") return json({ error: "bad note" }, 400);
  const note = typeof data.note === "string" ? data.note.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 500) : undefined;
  const mockId = typeof data.mockId === "string" && ID_RE.test(data.mockId) ? data.mockId : undefined;
  try {
    const r = await reportQuestion({ questionId, anonId, reason, note, mockId });
    if (!r.ok) return json({ error: r.error }, 404);
    return json(r);
  } catch (err) {
    console.error("[report]", errMsg(err));
    return json({ error: "could not save the report, please retry" }, 503);
  }
}
