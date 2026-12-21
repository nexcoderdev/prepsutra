/**
 * Shared helpers for the procedural (non-AI) question generators.
 * Pure: no DB, no Node APIs — runs on the server, in tests and (for rendering helpers) in the browser.
 *
 * Every generator builds a question whose answer is computed by the program (correct by construction),
 * writes the options, shuffles them with a seeded PRNG and returns the index of the correct one.
 */
import type { Diff } from "../mock/assemble";
import type { QuestionInput } from "../mock/validate";

export type Rand = () => number;

/** Deterministic PRNG (mulberry32). */
export function makeRand(seed: number): Rand {
  let a = seed >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [lo, hi] inclusive. */
export const ri = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T>(r: Rand, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
export function shuffled<T>(r: Rand, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** A generated question: the stored fields plus (for tests) the structured data it was built from. */
export interface GenQuestion extends QuestionInput {
  subject: string;
  topic: string;
  stemSvg: string | null;
  optionSvgs: string[];
  /** structured data the answer was derived from — used by unit tests for an independent re-check; never stored */
  meta?: unknown;
}

export type Generator = (r: Rand, d: Diff) => GenQuestion;

export interface McqParts {
  subject: string;
  topic: string;
  difficulty: Diff;
  questionEn: string;
  questionHi: string;
  /** correct option first, then distractors (at least 3 distinct ones after de-duplication) */
  correctEn: string;
  correctHi?: string;
  distractorsEn: string[];
  distractorsHi?: string[];
  explanationEn: string;
  explanationHi: string;
  conceptEn?: string | null;
  conceptHi?: string | null;
  shortcutEn?: string | null;
  shortcutHi?: string | null;
  subtopic?: string | null;
  idealTimeSec?: number | null;
  stemSvg?: string | null;
  /** svg per option, aligned with [correct, ...distractors] */
  correctSvg?: string;
  distractorSvgs?: string[];
  meta?: unknown;
}

/**
 * Build a 4-option MCQ: keeps the first three distractors that differ from the correct option and from each other,
 * shuffles, and records the correct index. Throws when fewer than 3 distinct distractors exist (generators retry).
 */
export function mcq(r: Rand, p: McqParts): GenQuestion {
  const en = [p.correctEn];
  const hi = [p.correctHi ?? p.correctEn];
  const svgs = [p.correctSvg ?? ""];
  const seen = new Set([norm(p.correctEn)]);
  p.distractorsEn.forEach((d, i) => {
    if (en.length >= 4) return;
    const k = norm(d);
    if (!k || seen.has(k)) return;
    seen.add(k);
    en.push(d);
    hi.push(p.distractorsHi?.[i] ?? d);
    svgs.push(p.distractorSvgs?.[i] ?? "");
  });
  if (en.length < 4) throw new Error("not enough distinct options");
  const order = shuffled(r, [0, 1, 2, 3]);
  const answerIndex = order.indexOf(0);
  const hasSvg = svgs.some(Boolean);
  return {
    subject: p.subject,
    topic: p.topic,
    questionEn: p.questionEn,
    questionHi: p.questionHi,
    optionsEn: order.map((i) => en[i]!),
    optionsHi: order.map((i) => hi[i]!),
    answerIndex,
    explanationEn: p.explanationEn,
    explanationHi: p.explanationHi,
    conceptEn: p.conceptEn ?? null,
    conceptHi: p.conceptHi ?? null,
    shortcutEn: p.shortcutEn ?? null,
    shortcutHi: p.shortcutHi ?? null,
    wrongReasonsEn: ["", "", "", ""],
    wrongReasonsHi: ["", "", "", ""],
    difficulty: p.difficulty,
    subtopic: p.subtopic ?? null,
    idealTimeSec: p.idealTimeSec ?? null,
    stemSvg: p.stemSvg ?? null,
    optionSvgs: hasSvg ? order.map((i) => svgs[i]!) : [],
    meta: p.meta,
  };
}

function norm(s: string): string {
  return String(s).replace(/\s+/g, "").toLowerCase();
}

/** Numeric distractors near the answer: distinct, positive (unless allowNeg), never equal to the answer. */
export function nearNumbers(r: Rand, ans: number, opts: { spread?: number[]; allowNeg?: boolean; integer?: boolean } = {}): number[] {
  const spreads = opts.spread ?? [1, 2, 3, 5, 10];
  const out: number[] = [];
  const base = Math.abs(ans) >= 50 ? Math.max(1, Math.round(Math.abs(ans) * 0.05)) : 1;
  let guard = 0;
  while (out.length < 6 && guard++ < 200) {
    const s = pick(r, spreads) * base * (r() < 0.5 ? -1 : 1);
    let v = ans + s;
    if (opts.integer !== false) v = Math.round(v);
    if (!opts.allowNeg && v <= 0) continue;
    if (v === ans || out.includes(v)) continue;
    out.push(v);
  }
  return out;
}

/** Format a number for display: integers plain, otherwise up to 2 decimals without trailing zeros. */
export function fmt(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

/** Indian money format: Rs 12,500 */
export function rs(n: number): string {
  return `Rs ${fmtIndian(n)}`;
}
export function fmtIndian(n: number): string {
  const neg = n < 0;
  const [int, dec] = fmt(Math.abs(n)).split(".");
  let s = int!;
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    s = `${rest},${last3}`;
  }
  return `${neg ? "-" : ""}${s}${dec ? `.${dec}` : ""}`;
}

/** Pick a difficulty-scaled value: [easy, medium, hard]. */
export function byDiff<T>(d: Diff, vals: [T, T, T]): T {
  return d === "EASY" ? vals[0] : d === "HARD" ? vals[2] : vals[1];
}

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
