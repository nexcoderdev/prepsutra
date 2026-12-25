/**
 * Registry of procedural (non-AI) generators: "subject:topic" → generator.
 * Questions they produce are stored with source GEN ("Practice · generated"), never labelled PYQ or AI.
 */
import type { Diff } from "../mock/assemble";
import { makeRand, type GenQuestion, type Generator, type Rand } from "./core";
import { genCounting, genEmbedded, genFigureOdd, genFigureSeries, genMirror, genPaperFolding } from "./figures";
import {
  genAges, genApproximation, genAverage, genDI, genHcfLcm, genMensuration, genMixture, genNumberSeries, genNumberSystem,
  genPartnership, genPercentage, genProfitLoss, genQuadratic, genRatio, genSiCi, genSimplification, genSpeed, genTimeWork,
} from "./quant";
import { errorSpotGenerator, factGenerator } from "./facts";
import { GK_TABLES } from "./facts-gk";
import { ENGLISH_ERROR_ROWS, ENGLISH_TABLES, HINDI_TABLES } from "./facts-lang";
import {
  genAnalogy, genCalendarClock, genClassification, genCoding, genDictionary, genDirection, genInequality, genLetterSeries,
  genMissingNumber, genRanking,
} from "./reasoning";

export const FIGURE_GENERATORS: Record<string, Generator> = {
  "reasoning:mirror-water": genMirror,
  "reasoning:counting-figures": genCounting,
  "reasoning:paper-folding": genPaperFolding,
  "reasoning:embedded-figure": genEmbedded,
  "reasoning:figure-series": genFigureSeries,
  "reasoning:figure-classification": genFigureOdd,
};

export const TEXT_GENERATORS: Record<string, Generator> = {
  "quant:number-series": genNumberSeries("quant"),
  "quant:simplification": genSimplification,
  "quant:approximation": genApproximation,
  "quant:percentage": genPercentage,
  "quant:profit-loss": genProfitLoss,
  "quant:si-ci": genSiCi,
  "quant:ratio-proportion": genRatio,
  "quant:average": genAverage,
  "quant:time-work": genTimeWork,
  "quant:speed-distance": genSpeed,
  "quant:hcf-lcm": genHcfLcm,
  "quant:number-system": genNumberSystem,
  "quant:ages": genAges,
  "quant:partnership": genPartnership,
  "quant:mixture-alligation": genMixture,
  "quant:mensuration": genMensuration,
  "quant:quadratic": genQuadratic,
  "quant:data-interpretation": genDI,
  "reasoning:number-series": genNumberSeries("reasoning"),
  "reasoning:letter-series": genLetterSeries,
  "reasoning:coding-decoding": genCoding,
  "reasoning:direction": genDirection,
  "reasoning:order-ranking": genRanking,
  "reasoning:analogy": genAnalogy,
  "reasoning:missing-number": genMissingNumber,
  "reasoning:classification": genClassification,
  "reasoning:calendar-clock": genCalendarClock,
  "reasoning:inequality": genInequality,
  "reasoning:dictionary-order": genDictionary,
};

/** Fact-table generators (English, Hindi, GA, history, polity, geography, economy, science, computer, CDP, EVS). */
export const FACT_GENERATORS: Record<string, Generator> = (() => {
  const out: Record<string, Generator> = {};
  for (const [topic, tables] of Object.entries(ENGLISH_TABLES)) out[`english:${topic}`] = factGenerator("english", topic, tables);
  for (const [topic, tables] of Object.entries(HINDI_TABLES)) out[`hindi:${topic}`] = factGenerator("hindi", topic, tables);
  for (const [subject, topics] of Object.entries(GK_TABLES))
    for (const [topic, tables] of Object.entries(topics)) out[`${subject}:${topic}`] = factGenerator(subject, topic, tables);
  out["english:error-spotting"] = errorSpotGenerator("english", "error-spotting", ENGLISH_ERROR_ROWS);
  return out;
})();

export const GENERATORS: Record<string, Generator> = { ...TEXT_GENERATORS, ...FIGURE_GENERATORS, ...FACT_GENERATORS };

export function hasGenerator(subject: string, topic: string): boolean {
  return `${subject}:${topic}` in GENERATORS;
}

/**
 * Closest generator topics for a syllabus topic that has no generator of its own. Generated questions always keep
 * the generator's real subject:topic (never relabelled), so a fill stays honest about what it asks.
 */
export const TOPIC_FALLBACKS: Record<string, string[]> = {
  "quant:algebra": ["quant:quadratic", "quant:simplification"],
  "quant:geometry": ["quant:mensuration"],
  "quant:trigonometry": ["quant:mensuration"],
  "quant:probability": ["quant:ratio-proportion", "quant:percentage"],
  "quant:statistics": ["quant:average"],
  "maths:algebra": ["quant:quadratic", "quant:simplification"],
  "maths:matrices": ["quant:simplification", "quant:number-system"],
  "maths:trigonometry": ["quant:mensuration"],
  "maths:coordinate-geometry": ["quant:mensuration"],
  "maths:calculus": ["quant:quadratic", "quant:simplification"],
  "maths:vectors": ["quant:mensuration", "quant:simplification"],
  "maths:statistics-probability": ["quant:average", "quant:ratio-proportion"],
  "maths:maths-pedagogy": ["cdp:learning-theories", "cdp:assessment"],
  "data:graph": ["quant:data-interpretation"],
  "data:table": ["quant:data-interpretation"],
  "reasoning:blood-relation": ["reasoning:coding-decoding", "reasoning:direction"],
  "reasoning:syllogism": ["reasoning:inequality"],
  "reasoning:venn-diagram": ["reasoning:classification"],
  "reasoning:puzzle": ["reasoning:order-ranking", "reasoning:inequality"],
  "reasoning:seating-arrangement": ["reasoning:order-ranking"],
  "reasoning:data-sufficiency": ["reasoning:inequality", "reasoning:order-ranking"],
  "reasoning:statement-conclusion": ["reasoning:inequality"],
  "reasoning:military-aptitude": ["reasoning:direction", "reasoning:mirror-water"],
  "english:cloze-test": ["english:fill-blanks"],
  "english:sentence-improvement": ["english:error-spotting", "english:fill-blanks"],
  "english:reading-comprehension": ["english:synonyms", "english:antonyms"],
  "english:para-jumbles": ["english:fill-blanks", "english:error-spotting"],
  "english:grammar": ["english:error-spotting", "english:fill-blanks", "english:voice"],
  "english:english-pedagogy": ["cdp:learning-theories", "cdp:assessment"],
  "hindi:upsarg-pratyay": ["hindi:sandhi", "hindi:samas"],
  "hindi:ling-vachan": ["hindi:vartani", "hindi:paryayvachi"],
  "hindi:karak": ["hindi:vartani", "hindi:samas"],
  "hindi:vakya-shuddhi": ["hindi:vartani"],
  "hindi:anekarthi": ["hindi:paryayvachi", "hindi:vilom"],
  "hindi:alankar": ["hindi:ras", "hindi:sahitya"],
  "hindi:gadyansh": ["hindi:muhavare", "hindi:paryayvachi", "hindi:vilom"],
  "hindi:hindi-pedagogy": ["cdp:learning-theories", "cdp:assessment"],
  "sanskrit:vyakaran": ["hindi:sandhi", "hindi:samas"],
  "sanskrit:shabd": ["hindi:tatsam-tadbhav", "hindi:paryayvachi"],
  "lifeskills:life-skills": ["cdp:development", "cdp:inclusive"],
  "lifeskills:management": ["cdp:assessment", "cdp:development"],
  "ga:current-affairs": ["ga:important-days", "ga:awards", "ga:sports", "economy:banking"],
  "ga:schemes": ["economy:basics", "polity:constitution"],
  "ga:defence": ["ga:static-gk", "ga:organisations"],
  "polity:public-admin": ["polity:constitution", "polity:parliament"],
  "science:sci-tech": ["science:physics", "computer:fundamentals"],
  "science:science-pedagogy": ["cdp:learning-theories", "cdp:assessment"],
  "evs:evs-pedagogy": ["cdp:learning-theories", "cdp:assessment"],
};

/** Subjects without generators of their own and the subject they borrow from. */
export const SUBJECT_ALIASES: Record<string, string> = { maths: "quant", data: "quant", sanskrit: "hindi", lifeskills: "cdp" };

/** Subjects whose questions can stand in for one another when a whole section is short. */
export const RELATED_SUBJECTS: Record<string, string[]> = {
  quant: ["reasoning"],
  maths: ["quant", "reasoning"],
  data: ["quant"],
  reasoning: ["quant"],
  english: [],
  hindi: [],
  sanskrit: ["hindi"],
  ga: ["history", "polity", "geography", "economy", "science", "computer"],
  history: ["ga", "polity", "geography"],
  polity: ["ga", "history", "economy"],
  geography: ["ga", "evs", "history"],
  economy: ["ga", "polity"],
  science: ["evs", "ga", "computer"],
  computer: ["ga", "science"],
  cdp: ["evs"],
  lifeskills: ["cdp"],
  evs: ["science", "geography", "cdp"],
};

/** Generator keys that can fill a syllabus topic, best first: its own, then curated fallbacks, then same topic in the alias subject. */
export function fillKeysFor(subject: string, topic: string): string[] {
  const key = `${subject}:${topic}`;
  const out: string[] = [];
  const add = (k: string) => {
    if (k in GENERATORS && !out.includes(k)) out.push(k);
  };
  add(key);
  for (const k of TOPIC_FALLBACKS[key] ?? []) add(k);
  const alias = SUBJECT_ALIASES[subject];
  if (alias) add(`${alias}:${topic}`);
  return out;
}

/** Every generator key of a subject (its alias subject when it has none). */
export function generatorKeysForSubject(subject: string): string[] {
  const own = Object.keys(GENERATORS).filter((k) => k.startsWith(`${subject}:`));
  if (own.length) return own;
  const alias = SUBJECT_ALIASES[subject];
  return alias ? Object.keys(GENERATORS).filter((k) => k.startsWith(`${alias}:`)) : [];
}
export function generatorKeys(): string[] {
  return Object.keys(GENERATORS);
}

/** Ordered candidate generator keys (with weights) for one section; see genFill. Pure. */
export function genFillTiers(topics: Array<{ subject: string; topic: string; weight: number }>, shortTopics: Record<string, number>): Array<Array<{ key: string; weight: number }>> {
  const tiers: Array<Array<{ key: string; weight: number }>> = [];
  const push = (list: Array<{ key: string; weight: number }>) => {
    const m = new Map<string, number>();
    for (const t of list) if (t.weight > 0) m.set(t.key, (m.get(t.key) ?? 0) + t.weight);
    if (m.size) tiers.push([...m].map(([key, weight]) => ({ key, weight })));
  };
  const first = (subject: string, topic: string) => fillKeysFor(subject, topic)[0];
  push(
    Object.entries(shortTopics).flatMap(([k, n]) => {
      const [subject, topic] = k.split(":");
      const key = first(subject!, topic!);
      return key ? [{ key, weight: n }] : [];
    }),
  );
  push(topics.flatMap((t) => fillKeysFor(t.subject, t.topic).map((key, j) => ({ key, weight: j === 0 ? t.weight : Math.max(1, t.weight / 2) }))));
  const subjects = [...new Set(topics.map((t) => t.subject))];
  push(subjects.flatMap((s) => generatorKeysForSubject(s).map((key) => ({ key, weight: 1 }))));
  const related = [...new Set(subjects.flatMap((s) => RELATED_SUBJECTS[s] ?? []))].filter((s) => !subjects.includes(s));
  push(related.flatMap((s) => generatorKeysForSubject(s).map((key) => ({ key, weight: 1 }))));
  return tiers;
}

const DIFFS: Diff[] = ["EASY", "MEDIUM", "HARD"];

/** One question; retries a few seeds when a generator could not make 4 distinct options. */
export function generateOne(subject: string, topic: string, r: Rand, difficulty?: Diff): GenQuestion | null {
  const g = GENERATORS[`${subject}:${topic}`];
  if (!g) return null;
  for (let i = 0; i < 12; i++) {
    const d = difficulty ?? DIFFS[Math.floor(r() * 3)]!;
    try {
      const q = g(r, d);
      if (q.optionsEn.length === 4 && q.answerIndex >= 0 && q.answerIndex < 4) return { ...q, subject, topic };
    } catch {
      // try the next random draw
    }
  }
  return null;
}

/** n questions for a topic (distinct by English stem + options + figures within the batch). */
export function generateQuestions(subject: string, topic: string, n: number, seed: number, difficulty?: Diff): GenQuestion[] {
  const r = makeRand(seed);
  const out: GenQuestion[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < n && guard++ < n * 6) {
    const q = generateOne(subject, topic, r, difficulty);
    if (!q) break;
    const k = `${q.questionEn}#${q.optionsEn.join("|")}#${q.stemSvg ?? ""}#${q.optionSvgs.join("|")}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

export { makeRand, type GenQuestion, type Generator };
export { countTriangles, countQuads, unfoldHoles, seriesFrame } from "./figures";
export * as geom from "./geom";
export { rootRelation } from "./quant";
export { chainRelation, clockAngle, direction8, shiftWord } from "./reasoning";
