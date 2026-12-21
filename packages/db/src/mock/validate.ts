/**
 * Validation + normalisation of bilingual MCQs coming from the AI Worker (or a PYQ import).
 * Pure: no DB, no Node APIs — shared by the server, tests and the admin import.
 */
import type { Diff } from "./assemble";
import { ensureQuestionMark, normalizeLine, normalizeText, qualityIssue, restoreLineBreaks } from "./quality";

export interface QuestionInput {
  questionHi: string;
  questionEn: string;
  optionsHi: string[];
  optionsEn: string[];
  answerIndex: number;
  explanationHi: string;
  explanationEn: string;
  conceptHi: string | null;
  conceptEn: string | null;
  shortcutHi: string | null;
  shortcutEn: string | null;
  wrongReasonsHi: string[];
  wrongReasonsEn: string[];
  difficulty: Diff;
  subtopic: string | null;
  idealTimeSec: number | null;
}

export interface ValidationResult {
  valid: QuestionInput[];
  dropped: Array<{ index: number; reason: string }>;
}

const MAX_Q = 2000;
const MAX_OPT = 400;
const MAX_EXPL = 3000;

/** Multi-line text (questions, explanations): line breaks are kept for statements, data rows and series. */
function str(v: unknown, max: number): string {
  return normalizeText(v, max);
}
function line(v: unknown, max: number): string {
  return normalizeLine(v, max);
}
function optStr(v: unknown, max: number): string | null {
  const s = str(v, max);
  return s ? s : null;
}
function strArr(v: unknown, max: number): string[] {
  return Array.isArray(v) ? v.map((x) => (typeof x === "number" ? String(x) : str(x, max))) : [];
}
function lineArr(v: unknown, max: number): string[] {
  return Array.isArray(v) ? v.map((x) => (typeof x === "number" ? String(x) : line(x, max))) : [];
}

/** Strip "A)", "(b)", "1." style prefixes models like to add to options. */
export function stripOptionLabel(s: string): string {
  return s.replace(/^\s*(?:\(?[A-Da-d1-4]\)|[A-Da-d1-4][.):]|\([A-Da-d1-4]\))\s+/, "").trim();
}

export function normalizeDifficulty(v: unknown): Diff {
  const s = String(v ?? "").toUpperCase();
  if (s.startsWith("E")) return "EASY";
  if (s.startsWith("H") || s === "DIFFICULT") return "HARD";
  return "MEDIUM";
}

/** Accepts 0-3, "0"-"3", "A"-"D", or 1-4 when `oneBased` is set. Returns null when invalid. */
export function normalizeAnswerIndex(v: unknown, oneBased = false): number | null {
  if (typeof v === "string") {
    const t = v.trim().toUpperCase().replace(/[().]/g, "");
    if (/^[A-D]$/.test(t)) return t.charCodeAt(0) - 65;
    if (/^\d$/.test(t)) v = Number(t);
    else return null;
  }
  if (typeof v !== "number" || !Number.isInteger(v)) return null;
  const n = oneBased ? v - 1 : v;
  return n >= 0 && n <= 3 ? n : null;
}

/** Unwraps {questions:[…]}, {data:[…]}, a single object, or a JSON string. */
export function unwrapQuestionList(raw: unknown): unknown[] {
  let v: unknown = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return [];
    }
  }
  if (Array.isArray(v)) return v;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["questions", "data", "items", "mcqs", "result"]) if (Array.isArray(o[k])) return o[k] as unknown[];
    if ("questionEn" in o || "questionHi" in o) return [o];
  }
  return [];
}

export function validateQuestion(raw: unknown, opts: { oneBased?: boolean } = {}): { ok: true; q: QuestionInput } | { ok: false; reason: string } {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "not an object" };
  const o = raw as Record<string, unknown>;
  const questionEn = ensureQuestionMark(restoreLineBreaks(str(o.questionEn ?? o.question_en ?? o.question, MAX_Q)));
  const questionHi = restoreLineBreaks(str(o.questionHi ?? o.question_hi, MAX_Q));
  if (questionEn.length < 5) return { ok: false, reason: "questionEn missing" };
  if (questionHi.length < 3) return { ok: false, reason: "questionHi missing" };
  const optionsEn = lineArr(o.optionsEn ?? o.options_en ?? o.options, MAX_OPT).map(stripOptionLabel);
  const optionsHi = lineArr(o.optionsHi ?? o.options_hi, MAX_OPT).map(stripOptionLabel);
  if (optionsEn.length !== 4 || optionsHi.length !== 4) return { ok: false, reason: "need exactly 4 options in both languages" };
  if (optionsEn.some((x) => !x) || optionsHi.some((x) => !x)) return { ok: false, reason: "empty option" };
  if (new Set(optionsEn.map((x) => x.toLowerCase())).size !== 4) return { ok: false, reason: "duplicate options" };
  const answerIndex = normalizeAnswerIndex(o.answerIndex ?? o.answer_index ?? o.answer, opts.oneBased);
  if (answerIndex === null) return { ok: false, reason: "answerIndex must be 0-3" };
  const explanationEn = str(o.explanationEn ?? o.explanation_en ?? o.explanation, MAX_EXPL);
  const explanationHi = str(o.explanationHi ?? o.explanation_hi, MAX_EXPL);
  if (!explanationEn && !explanationHi) return { ok: false, reason: "explanation missing" };
  const issue = qualityIssue({ questionEn, questionHi, optionsEn, optionsHi, explanationEn });
  if (issue) return { ok: false, reason: issue };
  const fix4 = (a: string[]) => {
    const out = [0, 1, 2, 3].map((i) => a[i] ?? "");
    out[answerIndex] = "";
    return out;
  };
  const ideal = Number(o.idealTimeSec);
  return {
    ok: true,
    q: {
      questionEn,
      questionHi,
      optionsEn,
      optionsHi,
      answerIndex,
      explanationEn: explanationEn || explanationHi,
      explanationHi: explanationHi || explanationEn,
      conceptEn: optStr(o.conceptEn, MAX_EXPL),
      conceptHi: optStr(o.conceptHi, MAX_EXPL),
      shortcutEn: optStr(o.shortcutEn ?? o.trickEn, MAX_EXPL),
      shortcutHi: optStr(o.shortcutHi ?? o.trickHi, MAX_EXPL),
      wrongReasonsEn: fix4(strArr(o.wrongReasonsEn ?? o.wrongOptionsEn, MAX_OPT * 2)),
      wrongReasonsHi: fix4(strArr(o.wrongReasonsHi ?? o.wrongOptionsHi, MAX_OPT * 2)),
      difficulty: normalizeDifficulty(o.difficulty),
      subtopic: line(o.subtopic, 120) || null,
      idealTimeSec: Number.isFinite(ideal) && ideal >= 10 && ideal <= 600 ? Math.round(ideal) : null,
    },
  };
}

/** Validate a model/worker response; drops bad items and duplicates (by content hash). */
export function validateGenerated(raw: unknown, opts: { oneBased?: boolean } = {}): ValidationResult {
  const list = unwrapQuestionList(raw);
  const valid: QuestionInput[] = [];
  const dropped: ValidationResult["dropped"] = [];
  const hashes = new Set<string>();
  list.forEach((item, index) => {
    const r = validateQuestion(item, opts);
    if (!r.ok) {
      dropped.push({ index, reason: r.reason });
      return;
    }
    const h = questionHash(r.q);
    if (hashes.has(h)) {
      dropped.push({ index, reason: "duplicate in batch" });
      return;
    }
    hashes.add(h);
    valid.push(r.q);
  });
  return { valid, dropped };
}

/** Normalised text used for dedupe: lowercase, no punctuation/whitespace, Devanagari kept. */
export function normalizeForHash(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "");
}

/** 64-bit FNV-1a as 16 hex chars (two 32-bit lanes). Dependency-free so it also runs in the browser/tests. */
export function fnv1a64(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

/**
 * Dedupe hash: same English question + same option set (order-insensitive) = same question.
 * Figure questions share their wording, so their SVGs (stem + options, order-insensitive) are part of the hash.
 */
export function questionHash(q: Pick<QuestionInput, "questionEn" | "optionsEn"> & { stemSvg?: string | null; optionSvgs?: string[] | null }): string {
  const opts = [...q.optionsEn].map(normalizeForHash).sort().join("|");
  const figs = q.stemSvg || q.optionSvgs?.some(Boolean) ? `#${fnv1a64(q.stemSvg ?? "")}#${[...(q.optionSvgs ?? [])].map((x) => fnv1a64(x)).sort().join("|")}` : "";
  return fnv1a64(`${normalizeForHash(q.questionEn)}#${opts}${figs}`);
}
