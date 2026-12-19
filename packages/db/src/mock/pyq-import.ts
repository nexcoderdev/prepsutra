/**
 * Parse an admin PYQ import (JSON array or CSV). Every row MUST carry a year and a source reference —
 * PYQ is only for real past-paper questions whose origin can be checked.
 */
import { isKnownTopic } from "../exams/topics";
import { validateQuestion, type QuestionInput } from "./validate";

export interface PyqRow extends QuestionInput {
  examSlug: string;
  subject: string;
  topic: string;
  year: number;
  shift: string | null;
  sourceRef: string;
}

export interface PyqParseResult {
  rows: PyqRow[];
  errors: Array<{ row: number; reason: string }>;
}

export const PYQ_CSV_HEADER = [
  "examSlug",
  "year",
  "shift",
  "sourceRef",
  "subject",
  "topic",
  "questionEn",
  "questionHi",
  "optionA_en",
  "optionB_en",
  "optionC_en",
  "optionD_en",
  "optionA_hi",
  "optionB_hi",
  "optionC_hi",
  "optionD_hi",
  "answer",
  "explanationEn",
  "explanationHi",
  "difficulty",
] as const;

/** RFC-4180-ish CSV parser (quotes, escaped quotes, newlines in quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += c;
      continue;
    }
    if (c === '"') q = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

function csvToObjects(text: string): Record<string, unknown>[] {
  const rows = parseCsv(text.trim());
  if (rows.length < 2) return [];
  const header = rows[0]!.map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const o: Record<string, string> = {};
    header.forEach((h, i) => (o[h] = (r[i] ?? "").trim()));
    return {
      ...o,
      optionsEn: [o.optionA_en, o.optionB_en, o.optionC_en, o.optionD_en],
      optionsHi: [o.optionA_hi, o.optionB_hi, o.optionC_hi, o.optionD_hi],
      answerIndex: o.answer,
    };
  });
}

export function parsePyqImport(text: string, examSlugs: Set<string>, defaults: { examSlug?: string } = {}): PyqParseResult {
  const t = text.trim();
  let items: unknown[] = [];
  let isCsv = false;
  const errors: PyqParseResult["errors"] = [];
  if (t.startsWith("[") || t.startsWith("{")) {
    try {
      const v = JSON.parse(t);
      items = Array.isArray(v) ? v : Array.isArray(v?.questions) ? v.questions : [v];
    } catch (e) {
      return { rows: [], errors: [{ row: 0, reason: `invalid JSON: ${e instanceof Error ? e.message : String(e)}` }] };
    }
  } else {
    items = csvToObjects(t);
    isCsv = true;
  }
  const rows: PyqRow[] = [];
  items.forEach((item, idx) => {
    const n = idx + 1;
    if (!item || typeof item !== "object") return errors.push({ row: n, reason: "not an object" });
    const o = item as Record<string, unknown>;
    const examSlug = String(o.examSlug ?? defaults.examSlug ?? "").trim();
    if (!examSlugs.has(examSlug)) return errors.push({ row: n, reason: `unknown examSlug "${examSlug}"` });
    const year = Number(o.year);
    if (!Number.isInteger(year) || year < 1990 || year > 2100) return errors.push({ row: n, reason: "year is required (e.g. 2023)" });
    const sourceRef = String(o.sourceRef ?? "").trim();
    if (sourceRef.length < 4) return errors.push({ row: n, reason: "sourceRef is required (official paper / answer-key URL or document name)" });
    const subject = String(o.subject ?? "").trim();
    const topic = String(o.topic ?? "").trim();
    if (!isKnownTopic(subject, topic)) return errors.push({ row: n, reason: `unknown subject/topic "${subject}:${topic}"` });
    // CSV answers are usually A-D or 1-4; JSON answers are 0-3 unless "answerBase": 1.
    const oneBased = isCsv ? /^[1-4]$/.test(String(o.answerIndex ?? "").trim()) : o.answerBase === 1;
    const v = validateQuestion(o, { oneBased });
    if (!v.ok) return errors.push({ row: n, reason: v.reason });
    rows.push({ ...v.q, examSlug, subject, topic, year, shift: o.shift ? String(o.shift).slice(0, 60) : null, sourceRef: sourceRef.slice(0, 500) });
  });
  return { rows, errors };
}
