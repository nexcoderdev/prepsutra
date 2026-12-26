import { NextResponse } from "next/server";
import { createMock, createRetryMock, getExam, isKnownTopic, type DifficultyChoice, type MockRequest } from "@tk/db";
import { errMsg, ID_RE, json, readBody } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Up to ~45 s is spent generating missing questions when the bank is short, so full mocks reach the official count. */
export const maxDuration = 60;
const SYNC_BUDGET_MS = 45_000;

function parseTopics(v: unknown): Array<{ subject: string; topic: string }> {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return raw
    .map((x) => {
      if (typeof x === "string") {
        const [subject, topic] = x.split(":");
        return { subject: subject?.trim() ?? "", topic: topic?.trim() ?? "" };
      }
      const o = (x ?? {}) as Record<string, unknown>;
      return { subject: String(o.subject ?? ""), topic: String(o.topic ?? "") };
    })
    .filter((t) => isKnownTopic(t.subject, t.topic))
    .slice(0, 8);
}

function parseExclude(v: unknown): string[] {
  let arr: unknown = v;
  if (typeof v === "string") {
    try {
      arr = JSON.parse(v);
    } catch {
      arr = v.split(",");
    }
  }
  return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string" && ID_RE.test(x)).slice(0, 3000) : [];
}

/**
 * POST /api/mock/new — assemble a fresh mock from the bank.
 * JSON: { exam, type: AI_MIX|SECTIONAL|TOPIC|RETRY, section?, topics?: ["quant:percentage"], count?, difficulty?: EASY|MEDIUM|HARD|MIXED,
 *        exclude?: [questionIds], attemptId? (RETRY: a mock of the questions that attempt got wrong) }
 * Form posts (no JS) get a 303 redirect to the test page.
 */
export async function POST(req: Request) {
  // Each call may run generators and up to 45 s of AI work: 8 mocks a minute per client is plenty for real use.
  const limited = rateLimit(req, "mock-new", 8);
  if (limited) return limited;
  const { data, isForm } = await readBody(req);
  if (String(data.type ?? "").toUpperCase() === "RETRY") {
    const attemptId = String(data.attemptId ?? "");
    if (!ID_RE.test(attemptId)) return json({ error: "bad attemptId" }, 400);
    try {
      const r = await createRetryMock(attemptId);
      if (!r.id) return isForm ? NextResponse.redirect(new URL(`/mock/result/${attemptId}?retry=empty`, req.url), 303) : json({ error: r.error }, 409);
      return isForm ? NextResponse.redirect(new URL(`/mock/m/${r.id}`, req.url), 303) : json(r);
    } catch (err) {
      console.error("[mock/new retry]", errMsg(err));
      return json({ error: "database unavailable, please retry" }, 503);
    }
  }
  const exam = getExam(String(data.exam ?? "").slice(0, 60));
  if (!exam) return json({ error: "unknown exam" }, 400);
  const type = String(data.type ?? "AI_MIX").toUpperCase();
  let request: MockRequest;
  if (type === "SECTIONAL") {
    const sectionId = String(data.section ?? "").slice(0, 60);
    if (!exam.sections.some((s) => s.id === sectionId)) return json({ error: "unknown section" }, 400);
    request = { type: "SECTIONAL", sectionId };
  } else if (type === "TOPIC") {
    const topics = parseTopics(data.topics);
    if (topics.length === 0) return json({ error: "pick at least one topic" }, 400);
    request = { type: "TOPIC", topics, count: Math.min(50, Math.max(5, Math.round(Number(data.count)) || 20)) };
  } else request = { type: "AI_MIX" };

  try {
    const d = String(data.difficulty ?? "MIXED").toUpperCase();
    const difficulty: DifficultyChoice = d === "EASY" || d === "MEDIUM" || d === "HARD" ? d : "MIXED";
    const r = await createMock(exam.slug, request, { exclude: parseExclude(data.exclude), difficulty, syncBudgetMs: SYNC_BUDGET_MS });
    if (r.shortfall || r.generated) console.log("[mock/new]", exam.slug, type, JSON.stringify({ q: r.questions, expected: r.expected, shortfall: r.shortfall, generated: r.generated, neurons: r.neurons }));
    if (!r.id) {
      if (isForm) return NextResponse.redirect(new URL(`/mock/${exam.slug}?empty=1`, req.url), 303);
      return json({ error: r.error ?? "could not create mock", empty: true }, 409);
    }
    if (isForm) return NextResponse.redirect(new URL(`/mock/m/${r.id}`, req.url), 303);
    return json(r);
  } catch (err) {
    console.error("[mock/new]", errMsg(err));
    if (isForm) return NextResponse.redirect(new URL(`/mock/${exam.slug}?error=1`, req.url), 303);
    return json({ error: "database unavailable, please retry" }, 503);
  }
}
