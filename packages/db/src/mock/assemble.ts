/**
 * Pure mock assembly (no DB): given a blueprint and a candidate pool, pick question ids
 * topic-weighted like the real exam, preferring questions the user has not seen,
 * questions written for the same exam, a PYQ/AI mix and a sensible difficulty spread.
 */
import type { TopicWeight } from "../exams/types";
import { isVisualTopic } from "./quality";

export type Source = "PYQ" | "AI" | "VIDEO_TOPIC" | "SAMPLE";
export type Diff = "EASY" | "MEDIUM" | "HARD";
export type DifficultyChoice = Diff | "MIXED";

/** Difficulty mix for a user's choice: a strong lean, so a thin bank still fills the mock. */
export function difficultyMixFor(choice: DifficultyChoice | undefined | null): Record<Diff, number> {
  switch (choice) {
    case "EASY":
      return { EASY: 0.8, MEDIUM: 0.2, HARD: 0 };
    case "MEDIUM":
      return { EASY: 0.15, MEDIUM: 0.7, HARD: 0.15 };
    case "HARD":
      return { EASY: 0, MEDIUM: 0.25, HARD: 0.75 };
    default:
      return { EASY: 0.3, MEDIUM: 0.5, HARD: 0.2 };
  }
}

export interface PoolQuestion {
  id: string;
  subject: string;
  topic: string;
  examSlug: string | null;
  source: Source;
  difficulty: Diff;
}

export interface BlueprintSection {
  id: string;
  count: number;
  topics: TopicWeight[];
}

export interface AssembleOptions {
  examSlug: string;
  /** exams considered "close" (same category) get a smaller bonus than the exact exam */
  familySlugs?: string[];
  /** ids the user has already seen — avoided unless the bank runs out */
  exclude?: Iterable<string>;
  /** share of PYQ questions to aim for when available (0..1). Default 0.3 */
  pyqShare?: number;
  /** difficulty mix to aim for. Default 30/50/20 */
  difficultyMix?: Record<Diff, number>;
  seed?: number;
}

export interface AssembledSection {
  id: string;
  questionIds: string[];
  /** how many questions the bank could not supply */
  shortfall: number;
  /** topics that were short (subject:topic -> missing) */
  shortTopics: Record<string, number>;
}

export interface AssembleResult {
  sections: AssembledSection[];
  questionIds: string[];
  shortfall: number;
  reusedSeen: number;
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Split `count` slots across weighted items: floor of the exact quota, then the remaining
 * slots go out randomly in proportion to the fractional parts (so small mocks still vary).
 * Sum of the result is always exactly `count`.
 */
export function allocate(weights: number[], count: number, rand: () => number = Math.random): number[] {
  const n = weights.length;
  if (n === 0 || count <= 0) return weights.map(() => 0);
  let ws = weights.map((x) => (Number.isFinite(x) ? Math.max(0, x) : 0));
  let total = ws.reduce((s, x) => s + x, 0);
  if (total <= 0) {
    ws = weights.map(() => 1);
    total = n;
  }
  const exact = ws.map((x) => (x * count) / total);
  const out = exact.map(Math.floor);
  let left = count - out.reduce((s, x) => s + x, 0);
  const frac = exact.map((x, i) => x - out[i]!);
  while (left > 0) {
    const sum = frac.reduce((s, x) => s + x, 0);
    let pick = 0;
    if (sum <= 1e-9) pick = Math.floor(rand() * n);
    else {
      let r = rand() * sum;
      for (let i = 0; i < n; i++) {
        r -= frac[i]!;
        if (r <= 0) {
          pick = i;
          break;
        }
        pick = i;
      }
    }
    out[pick]! += 1;
    frac[pick] = 0;
    left--;
  }
  return out;
}

const DEFAULT_MIX: Record<Diff, number> = { EASY: 0.3, MEDIUM: 0.5, HARD: 0.2 };

function pickDifficulty(mix: Record<Diff, number>, rand: () => number): Diff {
  const r = rand() * (mix.EASY + mix.MEDIUM + mix.HARD);
  if (r < mix.EASY) return "EASY";
  if (r < mix.EASY + mix.MEDIUM) return "MEDIUM";
  return "HARD";
}

export function assembleMock(blueprint: BlueprintSection[], pool: PoolQuestion[], opts: AssembleOptions): AssembleResult {
  const rand = rng(opts.seed ?? Date.now() % 2147483647);
  const exclude = new Set(opts.exclude ?? []);
  const family = new Set(opts.familySlugs ?? []);
  const pyqShare = opts.pyqShare ?? 0.3;
  const mix = opts.difficultyMix ?? DEFAULT_MIX;
  const used = new Set<string>();
  let reusedSeen = 0;

  // Index the pool by subject:topic, shuffled once so ties break randomly.
  const byKey = new Map<string, PoolQuestion[]>();
  for (const q of shuffle(pool, rand)) {
    const k = `${q.subject}:${q.topic}`;
    const list = byKey.get(k);
    if (list) list.push(q);
    else byKey.set(k, [q]);
  }

  const tier = (q: PoolQuestion): number => {
    const seen = exclude.has(q.id) ? 10 : 0;
    const affinity = q.examSlug === opts.examSlug ? 0 : q.examSlug && family.has(q.examSlug) ? 1 : 2;
    return seen + affinity;
  };

  /** Pick one question from candidates honouring tier, PYQ share and difficulty target. */
  const takeOne = (cands: PoolQuestion[]): PoolQuestion | null => {
    const free = cands.filter((q) => !used.has(q.id));
    if (free.length === 0) return null;
    const best = Math.min(...free.map(tier));
    // Unseen questions of any affinity beat seen ones; within unseen, prefer the closest exam but allow others.
    let group = free.filter((q) => tier(q) === best);
    if (best < 10) group = free.filter((q) => tier(q) < 10 && tier(q) <= best + 1);
    const wantPyq = rand() < pyqShare;
    const pyqs = group.filter((q) => q.source === "PYQ");
    const others = group.filter((q) => q.source !== "PYQ");
    let bucket = wantPyq ? (pyqs.length ? pyqs : others) : others.length ? others : pyqs;
    const d = pickDifficulty(mix, rand);
    const byDiff = bucket.filter((q) => q.difficulty === d);
    if (byDiff.length) bucket = byDiff;
    const pick = bucket[Math.floor(rand() * bucket.length)] ?? null;
    if (pick) {
      used.add(pick.id);
      if (exclude.has(pick.id)) reusedSeen++;
    }
    return pick;
  };

  const sections: AssembledSection[] = blueprint.map((bs) => {
    const ids: string[] = [];
    const shortTopics: Record<string, number> = {};
    // Picture-only topics (figure counting, mirror images …) cannot be shown as text: their share goes to the rest.
    const textTopics = bs.topics.filter((t) => !isVisualTopic(t.subject, t.topic));
    const topics = textTopics.length ? textTopics : bs.topics;
    const counts = allocate(
      topics.map((t) => t.weight),
      bs.count,
      rand,
    );
    let carry = 0;
    topics.forEach((t, i) => {
      const k = `${t.subject}:${t.topic}`;
      const cands = byKey.get(k) ?? [];
      for (let n = 0; n < counts[i]!; n++) {
        const q = takeOne(cands);
        if (q) ids.push(q.id);
        else {
          carry++;
          shortTopics[k] = (shortTopics[k] ?? 0) + 1;
        }
      }
    });
    // Fill topic shortfalls from the section's other topics, then from anything in the section's subjects.
    if (carry > 0) {
      const sectionKeys = [...new Set(bs.topics.map((t) => `${t.subject}:${t.topic}`))];
      const inSection = sectionKeys.flatMap((k) => byKey.get(k) ?? []);
      while (carry > 0) {
        const q = takeOne(inSection);
        if (!q) break;
        ids.push(q.id);
        carry--;
      }
      if (carry > 0) {
        const subjects = new Set(bs.topics.map((t) => t.subject));
        const inSubjects = pool.filter((q) => subjects.has(q.subject as never) && !isVisualTopic(q.subject, q.topic));
        while (carry > 0) {
          const q = takeOne(inSubjects);
          if (!q) break;
          ids.push(q.id);
          carry--;
        }
      }
      // Last resort inside the section's subjects: hand-written SAMPLE questions of any topic, even seen ones.
      if (carry > 0) {
        const subjects = new Set(bs.topics.map((t) => t.subject));
        const samples = pool.filter((q) => q.source === "SAMPLE" && subjects.has(q.subject as never));
        while (carry > 0) {
          const q = takeOne(samples);
          if (!q) break;
          ids.push(q.id);
          carry--;
        }
      }
    }
    return { id: bs.id, questionIds: shuffle(ids, rand), shortfall: carry, shortTopics };
  });

  return {
    sections,
    questionIds: sections.flatMap((s) => s.questionIds),
    shortfall: sections.reduce((n, s) => n + s.shortfall, 0),
    reusedSeen,
  };
}
