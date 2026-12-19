import { NextResponse } from "next/server";
import { createMock, getExam, isKnownTopic, type MockRequest } from "@tk/db";
import { errMsg, json, readBody } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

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
  return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string" && /^[a-z0-9]{8,40}$/i.test(x)).slice(0, 3000) : [];
}

/**
 * POST /api/mock/new — assemble a fresh mock from the bank.
 * JSON: { exam, type: AI_MIX|SECTIONAL|TOPIC, section?, topics?: ["quant:percentage"], count?, exclude?: [questionIds] }
 * Form posts (no JS) get a 303 redirect to the test page.
 */
export async function POST(req: Request) {
  const { data, isForm } = await readBody(req);
  const exam = getExam(String(data.exam ?? ""));
  if (!exam) return json({ error: "unknown exam" }, 400);
  const type = String(data.type ?? "AI_MIX").toUpperCase();
  let request: MockRequest;
  if (type === "SECTIONAL") {
    const sectionId = String(data.section ?? "");
    if (!exam.sections.some((s) => s.id === sectionId)) return json({ error: "unknown section" }, 400);
    request = { type: "SECTIONAL", sectionId };
  } else if (type === "TOPIC") {
    const topics = parseTopics(data.topics);
    if (topics.length === 0) return json({ error: "pick at least one topic" }, 400);
    request = { type: "TOPIC", topics, count: Number(data.count) || 20 };
  } else request = { type: "AI_MIX" };

  try {
    const r = await createMock(exam.slug, request, { exclude: parseExclude(data.exclude) });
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
