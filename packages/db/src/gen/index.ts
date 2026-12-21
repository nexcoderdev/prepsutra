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

export const GENERATORS: Record<string, Generator> = { ...TEXT_GENERATORS, ...FIGURE_GENERATORS };

export function hasGenerator(subject: string, topic: string): boolean {
  return `${subject}:${topic}` in GENERATORS;
}
export function generatorKeys(): string[] {
  return Object.keys(GENERATORS);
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
