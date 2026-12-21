/**
 * Question quality rules shared by the validator, the bank cleaner and tests.
 * Mirrors the rules inside workers/prepsutra-ai/worker.js (which cannot use regex backslashes).
 * Pure: no DB, no Node APIs.
 */

const BS = "\\";

/** LaTeX command names the model may write (used to tell `\frac` apart from a JSON `\f` escape). */
export const LATEX_CMDS = new Set(
  (
    "frac dfrac tfrac sqrt times div cdot pm mp le leq ge geq ne neq lt gt approx equiv sim simeq cong propto infty " +
    "pi theta alpha beta gamma delta Delta lambda mu sigma omega phi rho tau epsilon varepsilon eta zeta kappa xi psi chi nu " +
    "Gamma Theta Lambda Sigma Phi Omega Pi angle measuredangle triangle circ degree text textbf textrm mathrm mathbf left right " +
    "big Big bigl bigr overline underline hat bar vec widehat overrightarrow sum prod int lim log ln sin cos tan cot sec csc cosec " +
    "binom choose over cdots ldots dots quad qquad because therefore rightarrow leftarrow Rightarrow Leftrightarrow leftrightarrow " +
    "implies iff to perp parallel square boxed displaystyle begin end array matrix pmatrix cases mid nmid notin in subset subseteq " +
    "cup cap emptyset forall exists neg not land lor prime ast star bullet odot percent"
  ).split(" "),
);

const CONTROL_LETTER: Array<[string, string]> = [
  ["\b", "b"],
  ["\t", "t"],
  ["\f", "f"],
  ["\r", "r"],
];
const NL_CMDS = new Set(["neq", "notin", "nmid", "neg"]);

function letterRun(s: string, i: number): string {
  const m = /^[A-Za-z]+/.exec(s.slice(i));
  return m ? m[0] : "";
}

/** Put back LaTeX backslashes that JSON escapes turned into control characters (form feed + "rac" → \frac). */
export function repairLatex(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    let fixed = false;
    for (const [ctl, letter] of CONTROL_LETTER) {
      if (c === ctl) {
        const word = letter + letterRun(s, i + 1);
        if (word.length >= 2 && LATEX_CMDS.has(word)) {
          out += BS + letter;
          fixed = true;
        }
      }
    }
    if (!fixed && c === "\n" && NL_CMDS.has("n" + letterRun(s, i + 1))) {
      out += BS + "n";
      fixed = true;
    }
    if (!fixed) out += c;
  }
  return out;
}

/** Literal two-character `\n` (not `\neq`) becomes a newline, `\"` becomes `"`, stray trailing backslashes go. */
export function unescapeLiterals(s: string): string {
  return s
    .replace(/\\n/g, (m: string, offset: number) => (LATEX_CMDS.has(letterRun(s, offset + 1)) ? m : "\n"))
    .replace(/\\"/g, '"')
    .replace(/\\+$/gm, "");
}

/** Normalise stored text: keep line breaks, collapse spaces, at most one blank line in a row. */
export function normalizeText(v: unknown, max: number): string {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string") return "";
  const t = unescapeLiterals(repairLatex(v)).replace(/\r\n?/g, "\n").replace(/\t/g, " ");
  const lines = t.split("\n").map((l) => l.replace(/[ \u00a0]+/g, " ").trim());
  const kept: string[] = [];
  for (const l of lines) {
    if (l === "" && (kept.length === 0 || kept[kept.length - 1] === "")) continue;
    kept.push(l);
  }
  while (kept.length && kept[kept.length - 1] === "") kept.pop();
  return kept.join("\n").slice(0, max).trim();
}

/** Single-line variant for options and labels. */
export function normalizeLine(v: unknown, max: number): string {
  return normalizeText(v, max * 2).replace(/\n+/g, " ").slice(0, max).trim();
}

const FIGURE_PATTERNS: RegExp[] = [
  /\b(given|following|above|below|adjoining|accompanying|question|answer)\s+(figure|fig\.|diagram|image|picture|graph|chart)s?\b/i,
  /\b(figure|diagram|image|picture|graph|chart)s?\s+(below|above|given|shown)\b/i,
  /\bthe\s+(figure|diagram)s?\b/i,
  /\bfigure\s*(\(|[A-D]\b|\d)/i,
  /\bfig\./i,
  /\bmirror image|\bwater image|\bfront of (a|the) mirror|\bin the mirror\b/i,
  /\b(pie|bar|line)[- ]?(chart|graph)s?\b/i,
  /\bshown (below|above|in the)\b/i,
  /\bembedded figure|\bpaper is folded|\bfolded paper|\b(dice|cube) shown\b/i,
  /(दी गई|दिए गए|दिया गया|निम्न|निम्नलिखित|नीचे दी गई|नीचे दिए गए|ऊपर दी गई|उपरोक्त)\s*(आकृति|आकृतियों|चित्र|चित्रों|आरेख|ग्राफ|चार्ट)/,
  /(आकृति|चित्र|आरेख)\s*में/,
  /दर्पण के सामने|दर्पण प्रतिबिंब|दर्पण छवि|जल[- ]प्रतिबिंब|प्रश्न आकृति|उत्तर आकृति/,
];
const TABLE_PATTERNS: RegExp[] = [/\b(given|following)\s+(table|data)\b/i, /\b(table|data)\s+(below|given)\b/i, /(दी गई|निम्न|निम्नलिखित|नीचे दी गई)\s*तालिका/];

/** Why the text needs a picture we cannot show (empty string when it is self-contained). */
export function figureIssue(text: string): string {
  const t = String(text ?? "");
  for (const re of FIGURE_PATTERNS) if (re.test(t)) return `needs a figure (${re.exec(t)?.[0] ?? ""})`;
  if (/\bfigures?\b/i.test(t) && !/\bfigure out\b|\b(two|three|four|five|six)[- ]figure\b/i.test(t)) return "needs a figure";
  if (/\bdiagrams?\b/i.test(t) && !/\bvenn diagram/i.test(t)) return "needs a diagram";
  const dataLines = t.split("\n").filter((l) => l.trim()).length;
  for (const re of TABLE_PATTERNS) if (re.test(t) && dataLines < 3) return "refers to a table that is not included";
  return "";
}

const STOP_END = new Set(["the", "a", "an", "of", "and", "or", "with", "by", "from", "that", "which", "if", "says", "said"]);
const LABEL_END =
  /(conclusions?|statements?|assumptions?|arguments?|courses of action|information|data|given|says|said|follows|following|निष्कर्ष|कथन|तर्क|पूर्वधारणा|कहता है|कहती है|कहा)\s*:$/i;

function count(s: string, ch: string): number {
  return s.split(ch).length - 1;
}

/** Why the text looks cut off (empty string when it looks complete). */
export function truncationIssue(text: string, lang: "en" | "hi"): string {
  const t = String(text ?? "").trim();
  if (t.length < (lang === "hi" ? 6 : 10)) return "too short";
  const last = t[t.length - 1]!;
  if (",;\\(-".includes(last)) return "ends mid-sentence";
  if (LABEL_END.test(t)) return "ends at a label with nothing after it";
  const lastWord = (t.toLowerCase().split(/\s+/).pop() ?? "").replace(/[.,]/g, "");
  if (lang === "en" && /[a-z]$/i.test(t) && STOP_END.has(lastWord)) return "ends mid-sentence";
  if (count(t, '"') % 2 === 1) return "unbalanced quote";
  if (count(t, "\u201c") !== count(t, "\u201d")) return "unbalanced quote";
  if (count(t, "(") > count(t, ")")) return "unbalanced bracket";
  if (count(t.replace(/\\\$/g, ""), "$") % 2 === 1) return "unbalanced math";
  if (/conclusions/i.test(t) && !/\bII\b/.test(t)) return "conclusions missing";
  return "";
}

/** A wh-question that only lost its "?" gets it back. */
export function ensureQuestionMark(t: string): string {
  if (/^(what|which|who|whom|whose|when|where|why|how)\b/i.test(t) && /[A-Za-z0-9]$/.test(t)) return `${t}?`;
  return t;
}

export interface QualityFields {
  questionEn: string;
  questionHi: string;
  optionsEn: string[];
  optionsHi: string[];
  explanationEn?: string;
}

/** First problem that makes a question unusable, or "" when it is fine. */
export function qualityIssue(q: QualityFields): string {
  const f = figureIssue(`${q.questionEn}\n${q.questionHi}`) || figureIssue(q.optionsEn.join("\n"));
  if (f) return f;
  const en = truncationIssue(q.questionEn, "en");
  if (en) return `questionEn ${en}`;
  const hi = truncationIssue(q.questionHi, "hi");
  if (hi) return `questionHi ${hi}`;
  for (const o of [...q.optionsEn, ...q.optionsHi]) if (count(o, "$") % 2 === 1) return "unbalanced math in option";
  if (q.explanationEn && count(q.explanationEn, "$") % 2 === 1) return "unbalanced math in explanation";
  return "";
}

/**
 * Topics that are only ever asked with pictures. The AI must NEVER write them (it would produce text that refers to a
 * missing figure): top-ups and live fills skip them and the bank cleaner hides any AI question in them.
 * Only the procedural generators (packages/db/src/gen, source GEN) write these, with real SVG figures.
 */
export const VISUAL_TOPICS = new Set([
  "reasoning:mirror-water",
  "reasoning:paper-folding",
  "reasoning:embedded-figure",
  "reasoning:counting-figures",
  "reasoning:figure-series",
  "reasoning:figure-classification",
]);
export function isVisualTopic(subject: string, topic: string): boolean {
  return VISUAL_TOPICS.has(`${subject}:${topic}`);
}

/** True when the text contains LaTeX math ($…$, $$…$$, \(…\) or \[…\]). */
export function hasMath(s: string | null | undefined): boolean {
  return Boolean(s && (/\$[^$\n]+\$/.test(s) || /\\\(|\\\[/.test(s)));
}

/**
 * Text that lost its line breaks (older AI output): put "Statements:", "Conclusions:" and "I." / "II." items
 * back on their own lines so syllogisms read like the real paper. Text that already has line breaks is left alone.
 */
export function restoreLineBreaks(t: string): string {
  if (!t || t.includes("\n")) return t;
  if (!/(statements?|conclusions?|assumptions?|arguments?|courses? of action|कथन|निष्कर्ष|तर्क|पूर्वधारणा)\s*:/i.test(t)) return t;
  return t
    .replace(/\s*((?:statements?|conclusions?|assumptions?|arguments?|courses? of action|कथन|निष्कर्ष|तर्क|पूर्वधारणा)\s*:)\s*/gi, "\n$1\n")
    .replace(/\s+((?:I{1,3}|IV)[.)]\s)/g, "\n$1")
    .replace(/\n{2,}/g, "\n")
    .trim();
}
