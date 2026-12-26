/**
 * Fact-bank generators for subjects that cannot be computed (English, Hindi, GA, history, polity, geography,
 * economy, science, computer, CDP, EVS). Every question is built from a curated, hand-checked fact table, so the
 * key is correct by construction; distractors come from other rows of the same table (same group first) or from a
 * row's own curated wrong options. Pure: no DB, no Node APIs.
 *
 * Table formats (one row per line, fields separated by "|"):
 *  - pair  : "cueEn|cueHi|ansEn|ansHi[|group]"  (lang "bi"), or "cue|ans[|group]" (lang "en" / "hi": same text both sides)
 *  - qa    : "qEn|qHi|aEn|aHi|d1;d2;d3[;d4…]|d1Hi;d2Hi;d3Hi[;…]"  (curated distractors, 3 picked at random)
 *  - pick  : "correct|w1;w2;w3[;w4]" (spelling: choose the correct form; text identical in both languages)
 *  - blank : "stem|answer|d1;d2;d3[;…]" (stem in English with ___; options identical in both languages)
 */
import type { Diff } from "../mock/assemble";
import { mcq, pick, shuffled, type GenQuestion, type Generator, type Rand } from "./core";

type Tpl = (cue: string) => string;

export interface PairTable {
  kind: "pair";
  lang: "en" | "hi" | "bi";
  rows: string;
  /** question templates for "cue → answer" */
  qEn: Tpl;
  qHi: Tpl;
  /** optional reverse templates "answer → cue" (only for tables whose cues are unique per answer) */
  rEn?: Tpl;
  rHi?: Tpl;
  /** short concept line shown with the solution */
  conceptEn?: string;
  conceptHi?: string;
}
export interface QaTable {
  kind: "qa";
  rows: string;
  conceptEn?: string;
  conceptHi?: string;
}
export interface PickTable {
  kind: "pick";
  rows: string;
  qEn: string;
  qHi: string;
}
export interface BlankTable {
  kind: "blank";
  rows: string;
  qEn: string;
  qHi: string;
  conceptEn?: string;
  conceptHi?: string;
}
export type FactTable = PairTable | QaTable | PickTable | BlankTable;

interface PairRow {
  cueEn: string;
  cueHi: string;
  ansEn: string;
  ansHi: string;
  group: string;
}

const lines = (s: string) =>
  s
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

export function parsePairs(t: PairTable): PairRow[] {
  return lines(t.rows).map((l) => {
    const f = l.split("|").map((x) => x.trim());
    if (t.lang === "bi") return { cueEn: f[0]!, cueHi: f[1]!, ansEn: f[2]!, ansHi: f[3]!, group: f[4] ?? "" };
    return { cueEn: f[0]!, cueHi: f[0]!, ansEn: f[1]!, ansHi: f[1]!, group: f[2] ?? "" };
  });
}

function pairQuestion(t: PairTable, subject: string, topic: string, r: Rand, d: Diff): GenQuestion {
  const rows = parsePairs(t);
  const row = pick(r, rows);
  const reverse = Boolean(t.rEn && t.rHi) && r() < 0.35;
  // A distractor must never also be a correct answer: in forward mode its answer differs from the key's;
  // in reverse mode the cue offered must map to a different answer than the asked one.
  const others = rows.filter((x) => norm(x.ansEn) !== norm(row.ansEn));
  const same = shuffled(r, others.filter((x) => x.group === row.group));
  const rest = shuffled(r, others.filter((x) => x.group !== row.group));
  const pool = [...same, ...rest];
  const seen = new Set<string>();
  const dist: PairRow[] = [];
  for (const x of pool) {
    const k = norm(reverse ? x.cueEn : x.ansEn);
    if (seen.has(k)) continue;
    seen.add(k);
    dist.push(x);
    if (dist.length >= 3) break;
  }
  if (reverse) {
    return mcq(r, {
      subject,
      topic,
      difficulty: d,
      questionEn: t.rEn!(row.ansEn),
      questionHi: t.rHi!(row.ansHi),
      correctEn: row.cueEn,
      correctHi: row.cueHi,
      distractorsEn: dist.map((x) => x.cueEn),
      distractorsHi: dist.map((x) => x.cueHi),
      explanationEn: `${row.cueEn} — ${row.ansEn}.`,
      explanationHi: `${row.cueHi} — ${row.ansHi}।`,
      conceptEn: t.conceptEn ?? null,
      conceptHi: t.conceptHi ?? null,
      idealTimeSec: 30,
    });
  }
  return mcq(r, {
    subject,
    topic,
    difficulty: d,
    questionEn: t.qEn(row.cueEn),
    questionHi: t.qHi(row.cueHi),
    correctEn: row.ansEn,
    correctHi: row.ansHi,
    distractorsEn: dist.map((x) => x.ansEn),
    distractorsHi: dist.map((x) => x.ansHi),
    explanationEn: `${row.cueEn} — ${row.ansEn}.`,
    explanationHi: `${row.cueHi} — ${row.ansHi}।`,
    conceptEn: t.conceptEn ?? null,
    conceptHi: t.conceptHi ?? null,
    idealTimeSec: 30,
  });
}

function qaQuestion(t: QaTable, subject: string, topic: string, r: Rand, d: Diff): GenQuestion {
  const row = pick(r, lines(t.rows)).split("|").map((x) => x.trim());
  const [qEn, qHi, aEn, aHi, dEn, dHi] = row as [string, string, string, string, string, string?];
  const en = dEn.split(";").map((x) => x.trim());
  const hi = (dHi ?? dEn).split(";").map((x) => x.trim());
  const idx = shuffled(r, en.map((_, i) => i)).slice(0, 3);
  return mcq(r, {
    subject,
    topic,
    difficulty: d,
    questionEn: qEn,
    questionHi: qHi,
    correctEn: aEn,
    correctHi: aHi,
    distractorsEn: idx.map((i) => en[i]!),
    distractorsHi: idx.map((i) => hi[i] ?? en[i]!),
    explanationEn: `Correct answer: ${aEn}.`,
    explanationHi: `सही उत्तर: ${aHi}।`,
    conceptEn: t.conceptEn ?? null,
    conceptHi: t.conceptHi ?? null,
    idealTimeSec: 30,
  });
}

function pickQuestion(t: PickTable, subject: string, topic: string, r: Rand, d: Diff): GenQuestion {
  const [correct, wrong] = pick(r, lines(t.rows)).split("|").map((x) => x.trim()) as [string, string];
  const w = shuffled(r, wrong.split(";").map((x) => x.trim())).slice(0, 3);
  return mcq(r, {
    subject,
    topic,
    difficulty: d,
    questionEn: t.qEn,
    questionHi: t.qHi,
    correctEn: correct,
    distractorsEn: w,
    explanationEn: `The correct spelling is "${correct}".`,
    explanationHi: `शुद्ध वर्तनी "${correct}" है।`,
    idealTimeSec: 25,
  });
}

function blankQuestion(t: BlankTable, subject: string, topic: string, r: Rand, d: Diff): GenQuestion {
  const [stem, ans, wrong] = pick(r, lines(t.rows)).split("|").map((x) => x.trim()) as [string, string, string];
  const w = shuffled(r, wrong.split(";").map((x) => x.trim())).slice(0, 3);
  return mcq(r, {
    subject,
    topic,
    difficulty: d,
    questionEn: `${t.qEn}\n${stem}`,
    questionHi: `${t.qHi}\n${stem}`,
    correctEn: ans,
    distractorsEn: w,
    explanationEn: `"${ans}" is correct: ${stem.replace("___", ans)}`,
    explanationHi: `सही विकल्प "${ans}" है: ${stem.replace("___", ans)}`,
    conceptEn: t.conceptEn ?? null,
    conceptHi: t.conceptHi ?? null,
    idealTimeSec: 30,
  });
}

/** One generator for a topic from one or more fact tables (a table is picked at random, weighted by its rows). */
export function factGenerator(subject: string, topic: string, tables: FactTable[]): Generator {
  const weights = tables.map((t) => lines(t.rows).length);
  const total = weights.reduce((n, x) => n + x, 0);
  return (r: Rand, d: Diff) => {
    let x = r() * total;
    let t = tables[0]!;
    for (let i = 0; i < tables.length; i++) {
      x -= weights[i]!;
      if (x <= 0) {
        t = tables[i]!;
        break;
      }
    }
    switch (t.kind) {
      case "pair":
        return pairQuestion(t, subject, topic, r, d);
      case "qa":
        return qaQuestion(t, subject, topic, r, d);
      case "pick":
        return pickQuestion(t, subject, topic, r, d);
      case "blank":
        return blankQuestion(t, subject, topic, r, d);
    }
  };
}

/** Error-spotting: "part A / part B / part C / part D|errorIndex|correction" — options are the four parts. */
export function errorSpotGenerator(subject: string, topic: string, rows: string): Generator {
  const list = lines(rows);
  return (r: Rand, d: Diff) => {
    const [sentence, idxS, fix] = pick(r, list).split("|").map((x) => x.trim()) as [string, string, string];
    const parts = sentence.split("/").map((x) => x.trim());
    const idx = Number(idxS);
    const labels = ["(A)", "(B)", "(C)", "(D)"];
    const full = parts.map((p, i) => `${labels[i]} ${p}`).join(" ");
    return sortLabelled(mcq(r, {
      subject,
      topic,
      difficulty: d,
      questionEn: `Identify the segment that contains a grammatical error.\n${full}`,
      questionHi: `वह भाग पहचानिए जिसमें व्याकरण की त्रुटि है।\n${full}`,
      correctEn: `${labels[idx]} ${parts[idx]}`,
      distractorsEn: parts.map((p, i) => `${labels[i]} ${p}`).filter((_, i) => i !== idx),
      explanationEn: `Part ${labels[idx]} is wrong: ${fix}.`,
      explanationHi: `भाग ${labels[idx]} में त्रुटि है: ${fix}।`,
      idealTimeSec: 40,
    }));
  };
}

/** Keeps "(A) … (D)" option order for error spotting: re-sorts the shuffled options by their label. */
export function sortLabelled(q: GenQuestion): GenQuestion {
  if (!q.optionsEn.every((o) => /^\([A-D]\) /.test(o))) return q;
  const key = q.optionsEn[q.answerIndex];
  const order = q.optionsEn.map((_, i) => i).sort((a, b) => q.optionsEn[a]!.localeCompare(q.optionsEn[b]!));
  return {
    ...q,
    optionsEn: order.map((i) => q.optionsEn[i]!),
    optionsHi: order.map((i) => q.optionsHi[i]!),
    answerIndex: order.map((i) => q.optionsEn[i]).indexOf(key),
  };
}
