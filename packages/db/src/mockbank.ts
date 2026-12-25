/**
 * Question bank + mock lifecycle (server only — uses Prisma).
 * Shared by apps/web (start mock, submit attempt, background top-up) and apps/admin (crons, PYQ import, review).
 */
import { Prisma } from "@prisma/client";
import { prisma } from "./client";
import { EXAMS, getExam, sectionForTopic, sectionSubjects, sectionTotals, idealSecondsPerQuestion, topicLabel } from "./exams";
import type { ExamDef } from "./exams/types";
import { aiConfigured, aiGenerate, EST_NEURONS_PER_CALL, type GenerateResult } from "./ai";
import { allocate, assembleMock, difficultyMixFor, type DifficultyChoice, type PoolQuestion } from "./mock/assemble";
import { buildDailySpec, buildMockSpec, istDateKey, type MockRequest, type MockSpec } from "./mock/blueprint";
import { liveLayout, scoreAttempt, type AnswerInput, type KeyInfo, type MockSectionInfo, type QuestionOutcome } from "./mock/score";
import { fnv1a64, questionHash, type QuestionInput } from "./mock/validate";
import { isVisualTopic, normalizeLine, normalizeText, qualityIssue, restoreLineBreaks } from "./mock/quality";
import { fillKeysFor, genFillTiers, generateQuestions, generatorKeys, generatorKeysForSubject, hasGenerator, type GenQuestion } from "./gen";

export type QuestionSourceT = "PYQ" | "AI" | "VIDEO_TOPIC" | "SAMPLE" | "GEN";

export interface NewQuestion extends QuestionInput {
  examSlug: string | null;
  subject: string;
  topic: string;
  source: QuestionSourceT;
  pyqStyle?: boolean;
  year?: number | null;
  shift?: string | null;
  sourceRef?: string | null;
  verified?: boolean;
  /** generated figures (GEN only) */
  stemSvg?: string | null;
  optionSvgs?: string[];
}

// ------------------------------------------------------------------ exams
export async function syncExams(): Promise<number> {
  for (const e of EXAMS) {
    const data = JSON.parse(JSON.stringify(e)) as Prisma.InputJsonValue;
    await prisma.exam.upsert({
      where: { slug: e.slug },
      create: { slug: e.slug, name: e.name, nameHi: e.nameHi, category: e.category, data },
      update: { name: e.name, nameHi: e.nameHi, category: e.category, data, active: true },
    });
  }
  return EXAMS.length;
}

function familyOf(exam: ExamDef): string[] {
  return EXAMS.filter((e) => e.category === exam.category && e.slug !== exam.slug).map((e) => e.slug);
}

// ------------------------------------------------------------------ questions
export async function insertQuestions(items: NewQuestion[]): Promise<{ inserted: number; ids: string[]; duplicates: number }> {
  if (items.length === 0) return { inserted: 0, ids: [], duplicates: 0 };
  const rows: Prisma.QuestionCreateManyInput[] = items.map((q) => ({
    examSlug: q.examSlug,
    subject: q.subject,
    topic: q.topic,
    subtopic: q.subtopic,
    questionHi: q.questionHi,
    questionEn: q.questionEn,
    optionsHi: q.optionsHi,
    optionsEn: q.optionsEn,
    stemSvg: q.stemSvg ?? null,
    optionSvgs: q.optionSvgs ?? [],
    answerIndex: q.answerIndex,
    explanationHi: q.explanationHi,
    explanationEn: q.explanationEn,
    conceptHi: q.conceptHi,
    conceptEn: q.conceptEn,
    shortcutHi: q.shortcutHi,
    shortcutEn: q.shortcutEn,
    wrongReasonsHi: q.wrongReasonsHi,
    wrongReasonsEn: q.wrongReasonsEn,
    difficulty: q.difficulty,
    idealTimeSec: q.idealTimeSec,
    source: q.source,
    pyqStyle: Boolean(q.pyqStyle),
    year: q.year ?? null,
    shift: q.shift ?? null,
    sourceRef: q.sourceRef ?? null,
    verified: Boolean(q.verified),
    hash: questionHash(q),
  }));
  const created = await prisma.question.createManyAndReturn({ data: rows, skipDuplicates: true, select: { id: true } });
  return { inserted: created.length, ids: created.map((c) => c.id), duplicates: rows.length - created.length };
}

/**
 * Insert questions and return a usable id for EVERY row, in input order: the new row's id, or — when the question
 * already exists (same hash) — the existing row's id (unless that row is hidden). Rows without an id are skipped.
 */
export async function insertOrReuse(items: NewQuestion[]): Promise<{ inserted: number; ids: string[] }> {
  if (items.length === 0) return { inserted: 0, ids: [] };
  const hashes = items.map((q) => questionHash(q));
  const ins = await insertQuestions(items);
  const rows = await prisma.question.findMany({ where: { hash: { in: [...new Set(hashes)] }, hidden: false }, select: { id: true, hash: true } });
  const byHash = new Map(rows.map((r) => [r.hash, r.id]));
  const ids: string[] = [];
  for (const h of hashes) {
    const id = byHash.get(h);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return { inserted: ins.inserted, ids };
}

/** Bank size per subject:topic (all sources, or only / all but the given sources). */
export async function bankCounts(opts: { only?: QuestionSourceT[]; exclude?: QuestionSourceT[] } = {}): Promise<Map<string, number>> {
  const source = opts.only ? { in: opts.only } : opts.exclude ? { notIn: opts.exclude } : undefined;
  const rows = await prisma.question.groupBy({ by: ["subject", "topic"], where: { hidden: false, ...(source ? { source } : {}) }, _count: { _all: true } });
  return new Map(rows.map((r) => [`${r.subject}:${r.topic}`, r._count._all]));
}

export async function bankStats() {
  const [bySource, total, verified, mocks, attempts] = await Promise.all([
    prisma.question.groupBy({ by: ["source"], _count: { _all: true } }),
    prisma.question.count(),
    prisma.question.count({ where: { verified: true } }),
    prisma.mock.count(),
    prisma.attempt.count(),
  ]);
  return {
    total,
    verified,
    mocks,
    attempts,
    bySource: Object.fromEntries(bySource.map((r) => [r.source, r._count._all])) as Partial<Record<QuestionSourceT, number>>,
  };
}

async function poolFor(spec: MockSpec): Promise<PoolQuestion[]> {
  const subjects = [...new Set(spec.blueprint.flatMap((b) => b.topics.map((t) => t.subject)))];
  const rows = await prisma.question.findMany({
    where: { subject: { in: subjects }, hidden: false },
    select: { id: true, subject: true, topic: true, examSlug: true, source: true, difficulty: true },
    orderBy: { createdAt: "desc" },
    take: 20000,
  });
  return rows as PoolQuestion[];
}

// ------------------------------------------------------------------ mocks
export interface CreateMockResult {
  id: string | null;
  questions: number;
  expected: number;
  shortfall: number;
  error?: string;
}

/** Persist an assembled spec. Section counts reflect what the bank could supply; time scales with it. */
async function persistMock(spec: MockSpec, questionIds: string[][], extra: Partial<Prisma.MockCreateInput> = {}): Promise<string | null> {
  const sections: MockSectionInfo[] = [];
  const ids: string[] = [];
  spec.sections.forEach((s, i) => {
    const got = questionIds[i] ?? [];
    if (got.length === 0) return;
    sections.push({ ...s, count: got.length });
    ids.push(...got);
  });
  if (ids.length === 0) return null;
  const expected = spec.sections.reduce((n, s) => n + s.count, 0);
  const ratio = Math.min(1, ids.length / Math.max(1, expected));
  const kept = new Set(sections.map((s) => s.id));
  const papers = spec.papers
    ?.map((p) => {
      const pExpected = spec.sections.filter((s) => p.sectionIds.includes(s.id)).reduce((n, s) => n + s.count, 0);
      const pGot = sections.filter((s) => p.sectionIds.includes(s.id)).reduce((n, s) => n + s.count, 0);
      return { ...p, sectionIds: p.sectionIds.filter((x) => kept.has(x)), timeSec: Math.max(120, Math.round((p.timeSec * pGot) / Math.max(1, pExpected))) };
    })
    .filter((p) => p.sectionIds.length > 0);
  const durationSec = papers?.length ? papers.reduce((n, p) => n + p.timeSec, 0) : Math.max(180, Math.round(spec.durationSec * ratio));
  const mock = await prisma.mock.create({
    data: {
      examSlug: spec.examSlug,
      type: spec.type,
      title: spec.title,
      titleHi: spec.titleHi,
      questionIds: ids,
      sections: sections as unknown as Prisma.InputJsonValue,
      papers: papers?.length ? (papers as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
      durationSec,
      topic: spec.topic,
      ...extra,
    },
    select: { id: true },
  });
  return mock.id;
}

export interface CreateMockOptions {
  exclude?: string[];
  seed?: number;
  difficulty?: DifficultyChoice;
  /** When the bank is short, generate the missing questions now (ms budget; 0 = never). */
  syncBudgetMs?: number;
}

export async function createMock(examSlug: string, req: MockRequest, opts: CreateMockOptions = {}): Promise<CreateMockResult & { generated?: number; neurons?: number; procedural?: number }> {
  const exam = getExam(examSlug);
  if (!exam) return { id: null, questions: 0, expected: 0, shortfall: 0, error: "unknown exam" };
  const spec = buildMockSpec(exam, req);
  const pool = await poolFor(spec);
  const result = assembleMock(spec.blueprint, pool, {
    examSlug,
    familySlugs: familyOf(exam),
    exclude: opts.exclude,
    difficultyMix: difficultyMixFor(opts.difficulty),
    seed: opts.seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
  });
  const expected = spec.sections.reduce((n, s) => n + s.count, 0);
  const perSection = result.sections.map((s) => [...s.questionIds]);
  let shortfall = result.shortfall;
  let generated = 0;
  let neurons = 0;
  let procedural = 0;
  // 1) instant: procedural generators fill whatever the bank could not (no AI, no waiting)
  const missing = () => spec.sections.map((s, i) => Math.max(0, s.count - perSection[i]!.length));
  const fillNow = async () => {
    const fill = await genFill(spec, result.sections.map((s, i) => ({ shortfall: missing()[i]!, shortTopics: s.shortTopics })), {
      used: new Set(perSection.flat()),
      exclude: new Set(opts.exclude ?? []),
    });
    fill.forEach((ids, i) => perSection[i]!.push(...ids));
    procedural += fill.reduce((n, ids) => n + ids.length, 0);
    shortfall = missing().reduce((n, x) => n + x, 0);
  };
  if (shortfall > 0) await fillNow();
  // 2) live AI only for what is still missing, and never while Workers AI is quota-blocked
  if (shortfall > 0 && (opts.syncBudgetMs ?? 0) > 0 && aiConfigured() && !(await aiBlockedUntil())) {
    const rest = result.sections.map((sec, i) => ({ ...sec, shortfall: Math.max(0, spec.sections[i]!.count - perSection[i]!.length) }));
    const fill = await syncFill(exam, spec, rest, opts.syncBudgetMs!, opts.difficulty);
    fill.ids.forEach((ids, i) => perSection[i]!.push(...ids));
    generated = fill.inserted;
    neurons = fill.neurons;
    shortfall = missing().reduce((n, x) => n + x, 0);
  }
  // 3) whatever the AI could not supply (quota, timeout, rejects) is generated again so a mock is never saved short
  if (shortfall > 0) await fillNow();
  const id = await persistMock(spec, perSection);
  if (!id) return { id: null, questions: 0, expected, shortfall: expected, error: "question bank is empty for this exam" };
  return { id, questions: perSection.reduce((n, x) => n + x.length, 0), expected, shortfall, generated, neurons, procedural };
}

/** GEN rows ready to insert (shared across exams: examSlug null). */
export function genToNew(list: GenQuestion[]): NewQuestion[] {
  return list.map(({ meta: _meta, ...q }) => ({ ...q, examSlug: null, source: "GEN" as const, pyqStyle: false, verified: false }));
}

/**
 * Fill a mock's shortfall instantly from the procedural generators, widening the search until each section is full:
 *  1. the short topics themselves (or their closest generator topics),
 *  2. the section's other topics by weight,
 *  3. any generator in the section's subjects,
 *  4. generators of related subjects.
 * A generated question that already exists in the bank (same hash) is reused by id instead of being dropped.
 * Ids already in the mock (`used`) or seen by the user (`exclude`, preferred-not) are skipped. Returns new ids per section.
 */
export async function genFill(
  spec: MockSpec,
  sections: Array<{ shortfall: number; shortTopics: Record<string, number> }>,
  ctx: { used?: Set<string>; exclude?: Set<string>; seed?: number } = {},
): Promise<string[][]> {
  const out = sections.map(() => [] as string[]);
  const used = new Set(ctx.used ?? []);
  const exclude = ctx.exclude ?? new Set<string>();
  let seed = ctx.seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  for (let i = 0; i < sections.length; i++) {
    const target = sections[i]!.shortfall;
    if (target <= 0) continue;
    const tiers = genFillTiers(spec.blueprint[i]?.topics ?? [], sections[i]!.shortTopics);
    const skipped: string[] = [];
    for (const tier of tiers) {
      for (let round = 0; round < 3 && out[i]!.length < target; round++) {
        const need = target - out[i]!.length;
        const split = allocate(tier.map((t) => t.weight), need);
        const rows: NewQuestion[] = [];
        tier.forEach((t, x) => {
          const n = split[x] ?? 0;
          if (n <= 0) return;
          const [subject, topic] = t.key.split(":");
          seed = (seed + 104729) >>> 0;
          rows.push(...genToNew(generateQuestions(subject!, topic!, n + 2 + round * 2, seed)));
        });
        if (!rows.length) break;
        const { ids } = await insertOrReuse(rows);
        for (const id of ids) {
          if (out[i]!.length >= target) break;
          if (used.has(id)) continue;
          if (exclude.has(id)) {
            skipped.push(id);
            continue;
          }
          used.add(id);
          out[i]!.push(id);
        }
      }
      if (out[i]!.length >= target) break;
    }
    // last resort: questions this user has seen before are better than a short mock
    for (const id of skipped) {
      if (out[i]!.length >= target) break;
      if (used.has(id)) continue;
      used.add(id);
      out[i]!.push(id);
    }
  }
  return out;
}

/**
 * Generate the questions a mock is missing, in parallel, within a time budget (one Worker call ≈ 5 questions ≈ 35 s).
 * Returns the new ids per section (never more than each section's shortfall).
 */
async function syncFill(
  exam: ExamDef,
  spec: MockSpec,
  sections: Array<{ shortfall: number; shortTopics: Record<string, number> }>,
  budgetMs: number,
  difficulty?: DifficultyChoice,
): Promise<{ ids: string[][]; inserted: number; neurons: number }> {
  const out = sections.map(() => [] as string[]);
  if (await aiBlockedUntil()) return { ids: out, inserted: 0, neurons: 0 };
  const used = await neuronsUsedToday();
  const budget = dailyNeuronBudget();
  const maxCalls = Math.max(0, Math.min(6, Math.floor((budget - used) / EST_NEURONS_PER_CALL)));
  const tasks: Array<{ sec: number; subject: string; topic: string; count: number }> = [];
  sections.forEach((s, i) => {
    let need = s.shortfall;
    if (need <= 0) return;
    const short = Object.entries(s.shortTopics)
      .map(([k, n]) => ({ subject: k.split(":")[0]!, topic: k.split(":")[1]!, n }))
      .filter((t) => !isVisualTopic(t.subject, t.topic))
      .sort((a, b) => b.n - a.n);
    const fallback = (spec.blueprint[i]?.topics ?? []).filter((t) => !isVisualTopic(t.subject, t.topic)).sort((a, b) => b.weight - a.weight);
    const list = short.length ? short : fallback.map((t) => ({ subject: t.subject, topic: t.topic, n: 1 }));
    let j = 0;
    while (need > 0 && list.length && tasks.length < maxCalls) {
      const t = list[j % list.length]!;
      const count = Math.min(5, need + 1);
      tasks.push({ sec: i, subject: t.subject, topic: t.topic, count });
      need -= Math.max(1, count - 1);
      j++;
    }
  });
  if (tasks.length === 0) return { ids: out, inserted: 0, neurons: 0 };
  const results = await Promise.all(
    tasks.map((t) =>
      aiGenerate({ exam: exam.slug, examName: exam.name, subject: t.subject, topic: t.topic, count: t.count, difficulty: difficulty ?? "MIXED", pyqStyle: true }, budgetMs).then(
        (r) => ({ t, r }),
        (e: unknown) => ({ t, r: { questions: [], dropped: 0, error: String(e) } as GenerateResult }),
      ),
    ),
  );
  let inserted = 0;
  let neurons = 0;
  for (const { t, r } of results) {
    neurons += neuronsOf(r);
    if (isAiLimitError(r.error)) await blockAi(r.error!);
    if (r.questions.length === 0) continue;
    const sectionId = sectionForTopic(exam, t.subject, t.topic)?.id ?? exam.sections[0]!.id;
    const ins = await insertQuestions(
      r.questions.map((q) => ({ ...q, idealTimeSec: q.idealTimeSec ?? idealSecondsPerQuestion(exam, sectionId), examSlug: exam.slug, subject: t.subject, topic: t.topic, source: "AI", pyqStyle: true })),
    );
    inserted += ins.inserted;
    const room = sections[t.sec]!.shortfall - out[t.sec]!.length;
    out[t.sec]!.push(...ins.ids.slice(0, Math.max(0, room)));
  }
  if (neurons) await recordNeurons(neurons);
  return { ids: out, inserted, neurons };
}

/** One daily quiz per IST day, shared by everyone. Race-safe via the unique dailyKey. */
export async function getOrCreateDailyMock(dateKey = istDateKey()): Promise<string | null> {
  const existing = await prisma.mock.findUnique({ where: { dailyKey: dateKey }, select: { id: true } });
  if (existing) return existing.id;
  const spec = buildDailySpec(dateKey);
  const pool = await poolFor(spec);
  const seed = parseInt(fnv1a64(dateKey).slice(0, 8), 16);
  const result = assembleMock(spec.blueprint, pool, { examSlug: "daily", seed, pyqShare: 0.4 });
  try {
    return await persistMock(spec, result.sections.map((s) => s.questionIds), { dailyKey: dateKey });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return (await prisma.mock.findUnique({ where: { dailyKey: dateKey }, select: { id: true } }))?.id ?? null;
    }
    throw err;
  }
}

/** Trending mock built from specific (freshly generated) question ids. */
export async function createTrendingMock(exam: ExamDef, subject: string, topic: string, focus: string, focusHi: string, questionIds: string[], sourceRef: string) {
  const spec = buildMockSpec(exam, { type: "TRENDING", subject, topic, topicName: focus, topicNameHi: focusHi || focus, count: questionIds.length });
  spec.sections[0]!.count = questionIds.length;
  return persistMock(spec, [questionIds], { sourceRef });
}

export interface PublicQuestion {
  id: string;
  subject: string;
  topic: string;
  subtopic: string | null;
  questionHi: string;
  questionEn: string;
  optionsHi: string[];
  optionsEn: string[];
  difficulty: string;
  source: QuestionSourceT;
  pyqStyle: boolean;
  year: number | null;
  shift: string | null;
  stemSvg: string | null;
  optionSvgs: string[];
}

export const publicQuestionSelect = {
  id: true,
  subject: true,
  topic: true,
  subtopic: true,
  questionHi: true,
  questionEn: true,
  optionsHi: true,
  optionsEn: true,
  difficulty: true,
  source: true,
  pyqStyle: true,
  year: true,
  shift: true,
  stemSvg: true,
  optionSvgs: true,
} satisfies Prisma.QuestionSelect;

export const fullQuestionSelect = {
  ...publicQuestionSelect,
  answerIndex: true,
  explanationHi: true,
  explanationEn: true,
  conceptHi: true,
  conceptEn: true,
  shortcutHi: true,
  shortcutEn: true,
  wrongReasonsHi: true,
  wrongReasonsEn: true,
  idealTimeSec: true,
  sourceRef: true,
  verified: true,
  attemptCount: true,
  correctCount: true,
  totalTimeSec: true,
  timedCount: true,
} satisfies Prisma.QuestionSelect;

export type FullQuestion = Prisma.QuestionGetPayload<{ select: typeof fullQuestionSelect }>;

function orderByIds<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const m = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => m.get(id)).filter((x): x is T => Boolean(x));
}

/**
 * A question hidden after a mock was built (reported / auto-cleaned) would leave the mock short. Generated mocks get a
 * replacement from the same topic (or its closest generator) inserted right after the hidden one, in the same section;
 * the hidden id stays so earlier attempts still score as they did. PYQ papers are never padded with generated questions.
 */
async function repairMock(mock: { id: string; type: string; questionIds: string[]; sections: Prisma.JsonValue }, visible: Set<string>): Promise<{ questionIds: string[]; sections: Prisma.JsonValue } | null> {
  if (mock.type === "PYQ") return null;
  const sections = ((mock.sections as unknown as Array<MockSectionInfo & { replaced?: string[] }>) ?? []).map((s) => ({ ...s, replaced: [...(s.replaced ?? [])] }));
  const missing = unreplacedHidden(mock.questionIds, visible, sections);
  if (missing.length === 0 || missing.length > 60) return null;
  const secOf = sectionOfIndexLocal(sections, mock.questionIds);
  // one repair per mock per minute (concurrent loads would otherwise both add replacements)
  if (!(await acquireThrottle(`repair:${mock.id}`, 1))) return null;
  const meta = await prisma.question.findMany({ where: { id: { in: missing } }, select: { id: true, subject: true, topic: true } });
  const topicOf = new Map(meta.map((m) => [m.id, m]));
  const used = new Set(mock.questionIds);
  const ids = [...mock.questionIds];
  let seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  let added = 0;
  for (const hid of missing) {
    const pos = ids.indexOf(hid);
    const m = topicOf.get(hid);
    if (!m || pos < 0) continue;
    const keys = [...fillKeysFor(m.subject, m.topic), ...generatorKeysForSubject(m.subject)];
    let replacement: string | null = null;
    for (const k of keys.slice(0, 6)) {
      const [subject, topic] = k.split(":");
      seed = (seed + 7919) >>> 0;
      const { ids: got } = await insertOrReuse(genToNew(generateQuestions(subject!, topic!, 6, seed)));
      replacement = got.find((x) => !used.has(x)) ?? null;
      if (replacement) break;
    }
    if (!replacement) continue;
    used.add(replacement);
    ids.splice(pos + 1, 0, replacement);
    const sec = secOf.get(hid);
    if (sec) {
      sec.count += 1;
      sec.replaced.push(hid);
    }
    added++;
  }
  if (!added) return null;
  const sectionsJson = sections as unknown as Prisma.InputJsonValue;
  await prisma.mock.update({ where: { id: mock.id }, data: { questionIds: ids, sections: sectionsJson } });
  return { questionIds: ids, sections: sectionsJson as Prisma.JsonValue };
}

function sectionOfIndexLocal<S extends MockSectionInfo>(sections: S[], questionIds: string[]): Map<string, S> {
  const map = new Map<string, S>();
  let i = 0;
  for (const s of sections) for (let n = 0; n < s.count && i < questionIds.length; n++, i++) map.set(questionIds[i]!, s);
  const last = sections[sections.length - 1];
  for (; i < questionIds.length && last; i++) map.set(questionIds[i]!, last);
  return map;
}

/** Mock for the test screen: questions WITHOUT answers or explanations. Hidden (reported/broken) questions are left out. */
export async function getMockForTest(id: string) {
  let mock = await prisma.mock.findUnique({ where: { id } });
  if (!mock) return null;
  let rows = await prisma.question.findMany({ where: { id: { in: mock.questionIds }, hidden: false }, select: publicQuestionSelect });
  const visible = new Set(rows.map((r) => r.id));
  if (rows.length < mock.questionIds.length && unreplacedHidden(mock.questionIds, visible, (mock.sections as unknown as MockSectionInfo[]) ?? []).length) {
    try {
      const fixed = await repairMock(mock, visible);
      if (fixed) {
        mock = { ...mock, questionIds: fixed.questionIds, sections: fixed.sections };
        rows = await prisma.question.findMany({ where: { id: { in: mock.questionIds }, hidden: false }, select: publicQuestionSelect });
      }
    } catch {
      // serve what is there; the next load retries
    }
  }
  const layout = liveLayout((mock.sections as unknown as MockSectionInfo[]) ?? [], mock.questionIds, new Set(rows.map((r) => r.id)));
  const kept = new Set(layout.sections.map((s) => s.id));
  const papers = (mock.papers as unknown as Array<{ sectionIds: string[] }> | null)
    ?.map((p) => ({ ...p, sectionIds: p.sectionIds.filter((x) => kept.has(x)) }))
    .filter((p) => p.sectionIds.length > 0);
  return {
    mock: { ...mock, questionIds: layout.ids, sections: layout.sections.map(({ replaced: _r, ...x }: MockSectionInfo & { replaced?: string[] }) => x) as unknown as Prisma.JsonValue, papers: (papers?.length ? papers : null) as unknown as Prisma.JsonValue },
    questions: orderByIds(rows as PublicQuestion[], layout.ids),
  };
}

/** Hidden ids in a mock that have not been replaced yet (replacements are recorded per section in `replaced`). */
export function unreplacedHidden(questionIds: string[], visible: Set<string>, sections: Array<MockSectionInfo & { replaced?: string[] }>): string[] {
  const done = new Set(sections.flatMap((s) => s.replaced ?? []));
  return questionIds.filter((q) => !visible.has(q) && !done.has(q));
}

/**
 * Full questions (answers + solutions) only for ids that were in a mock this anonymous device has submitted an attempt
 * for. Used by public endpoints so the answer key of a running test can never be fetched by id.
 */
export async function getQuestionsFullForAnon(ids: string[], anonId: string): Promise<FullQuestion[]> {
  if (ids.length === 0) return [];
  const safeAnon = anonId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  if (!safeAnon) return [];
  const attempts = await prisma.attempt.findMany({ where: { anonId: safeAnon }, select: { mockId: true }, distinct: ["mockId"], take: 2000 });
  if (attempts.length === 0) return [];
  const mocks = await prisma.mock.findMany({ where: { id: { in: attempts.map((a) => a.mockId) }, questionIds: { hasSome: ids } }, select: { questionIds: true } });
  const allowed = new Set(mocks.flatMap((m) => m.questionIds));
  return getQuestionsFull(ids.filter((id) => allowed.has(id)));
}

export async function getQuestionsFull(ids: string[]): Promise<FullQuestion[]> {
  if (ids.length === 0) return [];
  const rows = await prisma.question.findMany({ where: { id: { in: ids.slice(0, 500) } }, select: fullQuestionSelect });
  return orderByIds(rows, ids);
}

// ------------------------------------------------------------------ attempts
export interface SubmitResult {
  id: string;
  score: number;
  maxScore: number;
  accuracy: number;
  correct: number;
  wrong: number;
  skipped: number;
  timeTakenSec: number;
  topics: Array<{ subject: string; topic: string; total: number; correct: number; wrong: number; labelEn: string; labelHi: string }>;
}

export async function submitAttempt(mockId: string, anonId: string, answers: AnswerInput[]): Promise<SubmitResult | null> {
  const mock = await prisma.mock.findUnique({ where: { id: mockId } });
  if (!mock) return null;
  const keyRows = await prisma.question.findMany({
    where: { id: { in: mock.questionIds } },
    select: { id: true, answerIndex: true, subject: true, topic: true, difficulty: true, hidden: true },
  });
  const keys = new Map<string, KeyInfo>(keyRows.map((k) => [k.id, { answerIndex: k.answerIndex, subject: k.subject, topic: k.topic, difficulty: k.difficulty }]));
  // Score what the test screen showed: hidden questions are dropped unless this person answered them.
  const answered = new Set(answers.filter((x) => x.choice !== null).map((x) => x.qid));
  const present = new Set(keyRows.filter((k) => !k.hidden || answered.has(k.id)).map((k) => k.id));
  const layout = liveLayout((mock.sections as unknown as MockSectionInfo[]) ?? [], mock.questionIds, present);
  const a = scoreAttempt(layout.sections, layout.ids, keys, answers);
  const safeAnon = anonId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "anon";
  const repeat = await prisma.attempt.findFirst({ where: { mockId, anonId: safeAnon }, select: { id: true } });
  const { outcomes, ...analysis } = a;
  const attempt = await prisma.attempt.create({
    data: {
      mockId,
      examSlug: mock.examSlug,
      anonId: safeAnon,
      answers: outcomes as unknown as Prisma.InputJsonValue,
      score: a.score,
      maxScore: a.maxScore,
      correct: a.correct,
      wrong: a.wrong,
      skipped: a.skipped,
      timeTakenSec: a.timeTakenSec,
      analysis: analysis as unknown as Prisma.InputJsonValue,
    },
    select: { id: true },
  });
  await prisma.mock.update({ where: { id: mockId }, data: { attemptCount: { increment: 1 } } });
  // Aggregate per-question stats only for a person's first attempt of a mock (retakes would skew "% correct").
  if (!repeat) {
    const touched = outcomes.filter((o) => o.status !== "skipped" || o.timeSec > 0);
    if (touched.length) {
      const values = touched.map(
        (o) =>
          Prisma.sql`(${o.qid}, ${o.status !== "skipped" ? 1 : 0}::int, ${o.status === "correct" ? 1 : 0}::int, ${o.status !== "skipped" ? o.timeSec : 0}::int, ${o.status !== "skipped" && o.timeSec > 0 ? 1 : 0}::int)`,
      );
      await prisma.$executeRaw`
        UPDATE "Question" AS q SET
          "attemptCount" = q."attemptCount" + v.att,
          "correctCount" = q."correctCount" + v.cor,
          "totalTimeSec" = q."totalTimeSec" + v.t,
          "timedCount"   = q."timedCount" + v.tc
        FROM (VALUES ${Prisma.join(values)}) AS v(id, att, cor, t, tc)
        WHERE q."id" = v.id`;
    }
  }
  return {
    id: attempt.id,
    score: a.score,
    maxScore: a.maxScore,
    accuracy: a.accuracy,
    correct: a.correct,
    wrong: a.wrong,
    skipped: a.skipped,
    timeTakenSec: a.timeTakenSec,
    topics: a.topics.map((t) => {
      const l = topicLabel(t.subject, t.topic);
      return { subject: t.subject, topic: t.topic, total: t.total, correct: t.correct, wrong: t.wrong, labelEn: l.en, labelHi: l.hi };
    }),
  };
}

export async function getAttemptResult(id: string) {
  const attempt = await prisma.attempt.findUnique({ where: { id } });
  if (!attempt) return null;
  const mock = await prisma.mock.findUnique({ where: { id: attempt.mockId } });
  if (!mock) return null;
  const [questions, total, below] = await Promise.all([
    getQuestionsFull(mock.questionIds),
    prisma.attempt.count({ where: { mockId: mock.id } }),
    prisma.attempt.count({ where: { mockId: mock.id, score: { lt: attempt.score } } }),
  ]);
  const percentile = total > 1 ? Math.round((below / (total - 1)) * 1000) / 10 : null;
  const above = await prisma.attempt.count({ where: { mockId: mock.id, score: { gt: attempt.score } } });
  const reported = await prisma.questionReport.findMany({ where: { anonId: attempt.anonId, questionId: { in: mock.questionIds } }, select: { questionId: true } });
  return { attempt, mock, questions, totalAttempts: total, percentile, rank: above + 1, reportedIds: reported.map((r) => r.questionId) };
}

// ------------------------------------------------------------------ listings
export async function listPyqPapers(examSlug: string) {
  return prisma.mock.findMany({
    where: { examSlug, type: "PYQ" },
    select: { id: true, title: true, titleHi: true, year: true, shift: true, questionIds: true, attemptCount: true, sourceRef: true },
    orderBy: [{ year: "desc" }, { shift: "asc" }],
    take: 200,
  });
}

export async function listTrendingMocks(limit = 12, examSlug?: string) {
  return prisma.mock.findMany({
    where: { type: "TRENDING", ...(examSlug ? { examSlug } : {}) },
    select: { id: true, examSlug: true, title: true, titleHi: true, sourceRef: true, createdAt: true, questionIds: true, attemptCount: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function examBankSize(exam: ExamDef): Promise<number> {
  const subjects = [...new Set(exam.sections.flatMap(sectionSubjects))];
  return prisma.question.count({ where: { subject: { in: subjects }, hidden: false } });
}

// ------------------------------------------------------------------ PYQ papers
/** (Re)build one PYQ mock per exam + year + shift from questions with source PYQ. */
export async function rebuildPyqMocks(examSlug: string): Promise<number> {
  const exam = getExam(examSlug);
  if (!exam) return 0;
  const qs = await prisma.question.findMany({
    where: { examSlug, source: "PYQ", year: { not: null } },
    select: { id: true, subject: true, topic: true, year: true, shift: true, sourceRef: true },
    orderBy: { createdAt: "asc" },
  });
  const groups = new Map<string, typeof qs>();
  for (const q of qs) {
    const k = `${q.year}|${q.shift ?? ""}`;
    groups.set(k, [...(groups.get(k) ?? []), q]);
  }
  const existing = await prisma.mock.findMany({ where: { examSlug, type: "PYQ" }, select: { id: true, year: true, shift: true } });
  let n = 0;
  const keep = new Set<string>();
  const totalQs = sectionTotals(exam.sections).questions;
  for (const [k, list] of groups) {
    const year = list[0]!.year!;
    const shift = list[0]!.shift ?? null;
    const bySection = exam.sections.map((s) => ({ s, ids: [] as string[] }));
    for (const q of list) {
      const sec = sectionForTopic(exam, q.subject, q.topic) ?? exam.sections[0]!;
      bySection.find((b) => b.s.id === sec.id)!.ids.push(q.id);
    }
    const used = bySection.filter((b) => b.ids.length > 0);
    const ids = used.flatMap((b) => b.ids);
    const sections: MockSectionInfo[] = used.map((b) => ({ id: b.s.id, name: b.s.name, nameHi: b.s.nameHi, count: b.ids.length, marks: b.s.marks, negative: b.s.negative, qualifying: b.s.qualifying }));
    const durationSec = Math.max(300, Math.round((exam.durationMin * 60 * Math.min(ids.length, totalQs)) / Math.max(1, totalQs)));
    const title = `${exam.short} PYQ ${year}${shift ? ` · ${shift}` : ""}`;
    const titleHi = `${exam.short} पिछले वर्ष का प्रश्नपत्र ${year}${shift ? ` · ${shift}` : ""}`;
    const sourceRef = list.find((q) => q.sourceRef)?.sourceRef ?? null;
    const prev = existing.find((m) => m.year === year && (m.shift ?? null) === shift);
    const data = { title, titleHi, questionIds: ids, sections: sections as unknown as Prisma.InputJsonValue, durationSec, sourceRef };
    if (prev) {
      await prisma.mock.update({ where: { id: prev.id }, data });
      keep.add(prev.id);
    } else {
      const m = await prisma.mock.create({ data: { ...data, examSlug, type: "PYQ", year, shift }, select: { id: true } });
      keep.add(m.id);
    }
    n++;
    void k;
  }
  const stale = existing.filter((m) => !keep.has(m.id)).map((m) => m.id);
  if (stale.length) await prisma.mock.deleteMany({ where: { id: { in: stale } } });
  return n;
}

// ------------------------------------------------------------------ AI neuron budget
/** Workers AI free tier is 10,000 neurons/day; override with AI_DAILY_NEURONS on a paid plan. */
export function dailyNeuronBudget(): number {
  const n = Number(process.env.AI_DAILY_NEURONS);
  return Number.isFinite(n) && n > 0 ? n : 10_000;
}

/** Workers AI resets the free allocation at 00:00 UTC, so the counter is per UTC day. */
const neuronKey = (day = new Date().toISOString().slice(0, 10)) => `aiNeurons:${day}`;

export async function neuronsUsedToday(): Promise<number> {
  const row = await prisma.setting.findUnique({ where: { key: neuronKey() } });
  return typeof row?.value === "number" ? row.value : 0;
}

/** Adds to today's (IST) neuron counter and returns the new total. */
export async function recordNeurons(n: number): Promise<number> {
  if (!n) return neuronsUsedToday();
  const key = neuronKey();
  const rows = await prisma.$queryRaw<Array<{ value: unknown }>>`
    INSERT INTO "Setting" ("key", "value") VALUES (${key}, to_jsonb(${Math.round(n)}::int))
    ON CONFLICT ("key") DO UPDATE SET "value" = to_jsonb(COALESCE(("Setting"."value")::text::numeric, 0) + ${Math.round(n)}::int)
    RETURNING "value"`;
  return Number(rows[0]?.value ?? n);
}

/** True when Workers AI refused because the daily free neurons are gone (resets 00:00 UTC). */
export function isAiLimitError(e: string | undefined): boolean {
  return Boolean(e && /4006|daily free allocation|neurons|HTTP 429/i.test(e));
}

/** Mark today's budget as spent so nothing else waits on a Worker that will refuse. */
export async function markNeuronsExhausted(): Promise<void> {
  const used = await neuronsUsedToday();
  const budget = dailyNeuronBudget();
  if (used < budget) await recordNeurons(budget - used);
}

// ------------------------------------------------------------------ Workers AI quota block (error 4006)
const AI_BLOCK_KEY = "aiQuotaBlock";
export interface AiBlock {
  until: string;
  reason: string;
  since: string;
}

/** Next Workers AI free-allocation reset (00:00 UTC) plus a 10-minute margin. */
export function nextAiReset(now = new Date()): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 10));
  return d;
}

export async function getAiBlock(): Promise<AiBlock | null> {
  const row = await prisma.setting.findUnique({ where: { key: AI_BLOCK_KEY } });
  const v = row?.value as unknown as AiBlock | null;
  return v && typeof v.until === "string" ? v : null;
}

/** The time AI calls are blocked until, or null when AI may be called now. */
export async function aiBlockedUntil(): Promise<Date | null> {
  const b = await getAiBlock();
  if (!b) return null;
  const t = new Date(b.until);
  return t.getTime() > Date.now() ? t : null;
}

/** Workers AI said 4006 (daily free allocation used up): skip every AI call until the next reset. */
export async function blockAi(reason: string): Promise<AiBlock> {
  const prev = await getAiBlock();
  const v: AiBlock = { until: nextAiReset().toISOString(), reason: reason.slice(0, 240), since: prev && new Date(prev.until).getTime() > Date.now() - 86_400_000 * 2 ? prev.since : new Date().toISOString() };
  await prisma.setting.upsert({ where: { key: AI_BLOCK_KEY }, create: { key: AI_BLOCK_KEY, value: v as unknown as Prisma.InputJsonValue }, update: { value: v as unknown as Prisma.InputJsonValue } });
  await markNeuronsExhausted();
  return v;
}

export async function clearAiBlock(): Promise<void> {
  await prisma.setting.deleteMany({ where: { key: AI_BLOCK_KEY } });
}

export function neuronsOf(r: Pick<GenerateResult, "usage" | "error">): number {
  if (r.usage?.measured) return r.usage.neurons;
  return r.error && /HTTP 4\d\d|not configured|HTTP 5\d\d/.test(r.error) ? 0 : EST_NEURONS_PER_CALL;
}

// ------------------------------------------------------------------ procedural seeding (GEN)
/** Generated questions to keep per topic: enough for several fresh full mocks of the exam that needs the topic most. */
export const GEN_DEFAULTS = { perTopicMin: 40, multiplier: 8, perTopicMax: 160 };

/** Questions one full mock needs from each subject:topic (max over all exams). */
export function topicMockNeeds(exams: ExamDef[] = EXAMS): Map<string, number> {
  const need = new Map<string, number>();
  for (const exam of exams)
    for (const s of exam.sections) {
      const total = s.topics.reduce((n, t) => n + t.weight, 0) || 1;
      for (const t of s.topics) {
        const k = `${t.subject}:${t.topic}`;
        need.set(k, Math.max(need.get(k) ?? 0, Math.ceil((t.weight / total) * s.questions)));
      }
    }
  return need;
}

export interface GenSeedStats {
  inserted: number;
  duplicates: number;
  topics: Array<{ key: string; have: number; target: number; added: number }>;
  ms: number;
}

/** Grow the GEN bank: every generator topic used by an exam gets up to its target, within `maxTotal` new rows. */
export async function seedGeneratedBank(opts: { maxTotal?: number; slugs?: string[]; budgetMs?: number } = {}): Promise<GenSeedStats> {
  const t0 = Date.now();
  const exams = opts.slugs?.length ? opts.slugs.map((x) => getExam(x)).filter((e): e is ExamDef => Boolean(e)) : EXAMS;
  const needs = topicMockNeeds(exams);
  const have = await bankCounts({ only: ["GEN"] });
  const stats: GenSeedStats = { inserted: 0, duplicates: 0, topics: [], ms: 0 };
  let left = opts.maxTotal ?? 3000;
  const plan = generatorKeys()
    .filter((k) => needs.has(k))
    .map((k) => {
      const target = Math.min(GEN_DEFAULTS.perTopicMax, Math.max(GEN_DEFAULTS.perTopicMin, needs.get(k)! * GEN_DEFAULTS.multiplier));
      return { key: k, have: have.get(k) ?? 0, target };
    })
    .filter((p) => p.have < p.target)
    .sort((a, b) => a.have / a.target - b.have / b.target);
  const deadline = Date.now() + (opts.budgetMs ?? 120_000);
  for (const p of plan) {
    if (left <= 0 || Date.now() > deadline) break;
    const want = Math.min(left, p.target - p.have);
    const [subject, topic] = p.key.split(":");
    const seed = (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0;
    const rows = genToNew(generateQuestions(subject!, topic!, want, seed));
    let added = 0;
    for (let i = 0; i < rows.length; i += 400) {
      const r = await insertQuestions(rows.slice(i, i + 400));
      added += r.inserted;
      stats.duplicates += r.duplicates;
    }
    stats.inserted += added;
    left -= added;
    stats.topics.push({ key: p.key, have: p.have, target: p.target, added });
  }
  stats.ms = Date.now() - t0;
  return stats;
}

// ------------------------------------------------------------------ AI top-up
export const TOPUP_DEFAULTS = { perTopicMin: 8, multiplier: 3 };

export interface TopUpStats {
  exams: string[];
  calls: number;
  generated: number;
  inserted: number;
  dropped: number;
  errors: string[];
  neurons: number;
  neuronsToday?: number;
  neuronBudget?: number;
  topics: string[];
  dropReasons?: Record<string, number>;
  skipped?: string;
  stoppedBy?: string;
  /** procedural seeding run before the AI calls */
  gen?: GenSeedStats | null;
  /** questions generated procedurally because an AI call failed */
  genFallback?: number;
  aiBlockedUntil?: string | null;
}

/** Deficits for one exam: how many more questions each topic needs to reach its target. Picture-only topics are skipped. */
export function examDeficits(exam: ExamDef, counts: Map<string, number>, cfg = TOPUP_DEFAULTS) {
  const out: Array<{ subject: string; topic: string; have: number; target: number; mockNeed: number; sectionId: string }> = [];
  const seen = new Set<string>();
  for (const s of exam.sections) {
    const live = s.topics.filter((t) => !isVisualTopic(t.subject, t.topic));
    const total = live.reduce((n, t) => n + t.weight, 0) || 1;
    for (const t of live) {
      const k = `${t.subject}:${t.topic}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const mockNeed = Math.ceil((t.weight / total) * s.questions);
      const target = Math.max(cfg.perTopicMin, mockNeed * cfg.multiplier);
      const have = counts.get(k) ?? 0;
      if (have < target) out.push({ subject: t.subject, topic: t.topic, have, target, mockNeed, sectionId: s.id });
    }
  }
  return out.sort((a, b) => a.have / a.target - b.have / b.target);
}

export interface BankPriority {
  key: string;
  subject: string;
  topic: string;
  have: number;
  target: number;
  score: number;
  exam: ExamDef;
  sectionId: string;
}

/**
 * Which topics to generate first across ALL exams. A topic shared by many exams counts once (the bank is shared);
 * topics that cannot even fill one full mock come first, popular exams weigh double.
 */
export function bankPriorities(counts: Map<string, number>, exams: ExamDef[] = EXAMS, cfg = TOPUP_DEFAULTS): BankPriority[] {
  const by = new Map<string, BankPriority>();
  for (const exam of exams) {
    const w = exam.popular ? 2 : 1;
    for (const d of examDeficits(exam, counts, cfg)) {
      const key = `${d.subject}:${d.topic}`;
      const urgent = d.have < d.mockNeed ? 4 * (d.mockNeed - d.have) : 0;
      const score = w * ((d.target - d.have) / d.target + urgent);
      const cur = by.get(key);
      if (!cur) by.set(key, { key, subject: d.subject, topic: d.topic, have: d.have, target: d.target, score, exam, sectionId: d.sectionId });
      else {
        cur.score += score;
        cur.target = Math.max(cur.target, d.target);
        if (w > (cur.exam.popular ? 2 : 1)) {
          cur.exam = exam;
          cur.sectionId = d.sectionId;
        }
      }
    }
  }
  return [...by.values()].sort((a, b) => b.score - a.score);
}

export interface TopUpOptions {
  budgetMs: number;
  maxCalls: number;
  perCall?: number;
  /** parallel Worker calls (default 3) */
  concurrency?: number;
  /** share of the daily neuron budget top-ups may use (default 0.8; the rest is kept for filling mocks live) */
  neuronShare?: number;
  /** limit to these exams (default: every exam, most-short first) */
  slugs?: string[];
  /** neurons this run may spend (spreads the daily budget over the day's runs) */
  runNeurons?: number;
  /** seed the GEN bank first (default true); max new generated rows this run */
  gen?: boolean;
  genMax?: number;
}

/**
 * Grow the bank: first the procedural generators (instant, no AI), then Workers AI where it is shortest, within time,
 * call and daily neuron budgets. A 4006 (daily allocation used up) blocks AI until the next reset — no retries.
 * When an AI call fails for any reason, that topic falls back to its generator (when one exists).
 */
export async function topUpBank(opts: TopUpOptions): Promise<TopUpStats> {
  const stats: TopUpStats = { exams: [], calls: 0, generated: 0, inserted: 0, dropped: 0, errors: [], neurons: 0, topics: [], dropReasons: {}, genFallback: 0 };
  const exams = opts.slugs?.length ? opts.slugs.map((x) => getExam(x)).filter((e): e is ExamDef => Boolean(e)) : EXAMS;
  stats.exams = exams.map((e) => e.slug);
  stats.gen = opts.gen === false ? null : await seedGeneratedBank({ maxTotal: opts.genMax ?? 1500, slugs: opts.slugs, budgetMs: Math.min(90_000, opts.budgetMs * 0.4) });
  if (!aiConfigured()) return { ...stats, skipped: "AI worker not configured (AI_WORKER_URL / AI_WORKER_KEY)" };
  const blocked = await aiBlockedUntil();
  if (blocked) return { ...stats, aiBlockedUntil: blocked.toISOString(), stoppedBy: `Workers AI quota blocked until ${blocked.toISOString()}` };
  const deadline = Date.now() + opts.budgetMs;
  const budget = dailyNeuronBudget();
  const cap = budget * (opts.neuronShare ?? 0.8);
  let used = await neuronsUsedToday();
  stats.neuronBudget = budget;
  // AI priorities ignore generated questions (the AI adds variety), and topics without a generator go first.
  const counts = await bankCounts({ exclude: ["GEN"] });
  const all = bankPriorities(counts, exams).filter((p) => !isVisualTopic(p.subject, p.topic));
  const queue = [...all.filter((p) => !hasGenerator(p.subject, p.topic)), ...all.filter((p) => hasGenerator(p.subject, p.topic))];
  let next = 0;
  let quotaHit = false;
  let anyOk = false;
  const fallback = async (d: BankPriority, n: number) => {
    if (!hasGenerator(d.subject, d.topic)) return;
    const ins = await insertQuestions(genToNew(generateQuestions(d.subject, d.topic, n, (Date.now() ^ (next * 7919)) >>> 0)));
    stats.genFallback! += ins.inserted;
  };
  const worker = async (once = false) => {
    for (;;) {
      if (quotaHit) return;
      if (stats.calls >= opts.maxCalls) return void (stats.stoppedBy ??= "maxCalls");
      if (Date.now() > deadline - Math.min(40_000, opts.budgetMs * 0.5)) return void (stats.stoppedBy ??= "time");
      if (used + EST_NEURONS_PER_CALL > cap) return void (stats.stoppedBy ??= "daily neuron budget");
      if (opts.runNeurons !== undefined && stats.neurons + EST_NEURONS_PER_CALL > opts.runNeurons) return void (stats.stoppedBy ??= "this run's neuron share");
      const d = queue[next++];
      if (!d) return void (stats.stoppedBy ??= "bank full");
      stats.calls++;
      used += EST_NEURONS_PER_CALL; // reserve; corrected below
      const want = Math.max(3, Math.min(opts.perCall ?? 5, d.target - d.have));
      const r = await aiGenerate({ exam: d.exam.slug, examName: d.exam.name, subject: d.subject, topic: d.topic, count: want, pyqStyle: true }, Math.min(58_000, deadline - Date.now()));
      const n = neuronsOf(r);
      used += n - EST_NEURONS_PER_CALL;
      stats.neurons += n;
      for (const reason of r.reasons ?? []) {
        const k = reason.replace(/\(.*$/, "").slice(0, 60);
        stats.dropReasons![k] = (stats.dropReasons![k] ?? 0) + 1;
      }
      if (r.error) {
        stats.errors.push(`${d.key}: ${r.error}`.slice(0, 200));
        await fallback(d, want);
        if (isAiLimitError(r.error)) {
          quotaHit = true;
          const b = await blockAi(r.error);
          stats.aiBlockedUntil = b.until;
          return void (stats.stoppedBy = "Workers AI daily limit (4006) — blocked until next reset");
        }
        if (once) return;
        continue;
      }
      anyOk = true;
      stats.generated += r.questions.length;
      stats.dropped += r.dropped;
      const ideal = idealSecondsPerQuestion(d.exam, d.sectionId);
      const ins = await insertQuestions(
        r.questions.map((q) => ({ ...q, idealTimeSec: q.idealTimeSec ?? ideal, examSlug: d.exam.slug, subject: d.subject, topic: d.topic, source: "AI", pyqStyle: true, verified: false })),
      );
      stats.inserted += ins.inserted;
      stats.topics.push(`${d.exam.slug}/${d.key}+${ins.inserted}`);
      counts.set(d.key, d.have + ins.inserted);
      if (once) return;
    }
  };
  // The first call runs alone: when the quota is still gone it is the only call made.
  await worker(true);
  if (!quotaHit) await Promise.all(Array.from({ length: Math.max(1, opts.concurrency ?? 3) }, () => worker()));
  if (!quotaHit && anyOk && (await getAiBlock())) await clearAiBlock();
  stats.neuronsToday = stats.neurons ? await recordNeurons(stats.neurons) : used;
  return stats;
}

/** Back-compat wrapper (admin "Top up now", web background top-up): grow the bank for specific exams. */
export async function topUpExams(slugs: string[], opts: { budgetMs: number; maxCalls: number; perCall?: number }): Promise<TopUpStats> {
  return topUpBank({ ...opts, slugs, concurrency: Math.min(3, opts.maxCalls) });
}

// ------------------------------------------------------------------ bank cleaning
export interface CleanStats {
  scanned: number;
  hidden: number;
  fixed: number;
  reasons: Record<string, number>;
  samples: Array<{ id: string; reason: string; text: string }>;
}

/**
 * Scan the AI / trending / sample bank with the same rules as the validator: questions that need a figure, look cut off
 * or have broken math are hidden (never deleted, so old attempts keep their solutions); fixable text is repaired in place.
 */
export async function cleanBank(opts: { maxRows?: number; budgetMs?: number } = {}): Promise<CleanStats> {
  const stats: CleanStats = { scanned: 0, hidden: 0, fixed: 0, reasons: {}, samples: [] };
  const deadline = Date.now() + (opts.budgetMs ?? 60_000);
  let cursor: string | undefined;
  const toHide = new Map<string, string[]>();
  for (;;) {
    if (Date.now() > deadline || stats.scanned >= (opts.maxRows ?? 50_000)) break;
    const rows = await prisma.question.findMany({
      where: { hidden: false, source: { in: ["AI", "VIDEO_TOPIC", "SAMPLE"] } },
      select: { id: true, subject: true, topic: true, questionEn: true, questionHi: true, optionsEn: true, optionsHi: true, explanationEn: true, explanationHi: true },
      orderBy: { id: "asc" },
      take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (rows.length === 0) break;
    cursor = rows[rows.length - 1]!.id;
    for (const q of rows) {
      stats.scanned++;
      const fixed = {
        questionEn: restoreLineBreaks(normalizeText(q.questionEn, 2000)),
        questionHi: restoreLineBreaks(normalizeText(q.questionHi, 2000)),
        optionsEn: q.optionsEn.map((o) => normalizeLine(o, 400)),
        optionsHi: q.optionsHi.map((o) => normalizeLine(o, 400)),
        explanationEn: normalizeText(q.explanationEn, 3000),
        explanationHi: normalizeText(q.explanationHi, 3000),
      };
      const reason = isVisualTopic(q.subject, q.topic) ? "picture-only topic" : qualityIssue(fixed);
      if (reason) {
        const k = reason.replace(/\(.*$/, "").trim();
        stats.reasons[k] = (stats.reasons[k] ?? 0) + 1;
        toHide.set(k, [...(toHide.get(k) ?? []), q.id]);
        if (stats.samples.length < 12) stats.samples.push({ id: q.id, reason, text: q.questionEn.slice(0, 120) });
        continue;
      }
      const changed =
        fixed.questionEn !== q.questionEn ||
        fixed.questionHi !== q.questionHi ||
        fixed.explanationEn !== q.explanationEn ||
        fixed.explanationHi !== q.explanationHi ||
        fixed.optionsEn.join("|") !== q.optionsEn.join("|") ||
        fixed.optionsHi.join("|") !== q.optionsHi.join("|");
      if (changed && fixed.optionsEn.every(Boolean) && fixed.optionsHi.every(Boolean)) {
        await prisma.question.update({ where: { id: q.id }, data: fixed });
        stats.fixed++;
      }
    }
  }
  for (const [reason, ids] of toHide) {
    for (let i = 0; i < ids.length; i += 500) {
      const r = await prisma.question.updateMany({ where: { id: { in: ids.slice(i, i + 500) } }, data: { hidden: true, flagReason: `auto: ${reason}`.slice(0, 200) } });
      stats.hidden += r.count;
    }
  }
  return stats;
}

// ------------------------------------------------------------------ reports
export const REPORT_REASONS = ["wrong-answer", "incomplete", "needs-figure", "translation", "typo", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
/** Distinct reports after which a question is hidden from new mocks. */
export const REPORTS_TO_HIDE = 2;

export async function reportQuestion(input: { questionId: string; anonId: string; reason: string; note?: string; mockId?: string }) {
  const reason = (REPORT_REASONS as readonly string[]).includes(input.reason) ? input.reason : "other";
  const anonId = input.anonId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "anon";
  const q = await prisma.question.findUnique({ where: { id: input.questionId }, select: { id: true } });
  if (!q) return { ok: false as const, error: "question not found" };
  try {
    await prisma.questionReport.create({
      data: { questionId: q.id, anonId, reason, note: input.note?.slice(0, 500) || null, mockId: input.mockId?.slice(0, 40) || null },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return { ok: true as const, duplicate: true, hidden: false };
    throw err;
  }
  const updated = await prisma.question.update({ where: { id: q.id }, data: { reportCount: { increment: 1 } }, select: { reportCount: true, hidden: true } });
  let hidden = updated.hidden;
  if (!hidden && updated.reportCount >= REPORTS_TO_HIDE) {
    await prisma.question.update({ where: { id: q.id }, data: { hidden: true, flagReason: `reports: ${updated.reportCount}` } });
    hidden = true;
  }
  return { ok: true as const, duplicate: false, hidden };
}

export async function listReports(opts: { resolved?: boolean; take?: number } = {}) {
  const reports = await prisma.questionReport.findMany({
    where: { resolved: opts.resolved ?? false },
    orderBy: { createdAt: "desc" },
    take: opts.take ?? 200,
  });
  const qs = await prisma.question.findMany({
    where: { id: { in: [...new Set(reports.map((r) => r.questionId))] } },
    select: { id: true, questionEn: true, questionHi: true, optionsEn: true, answerIndex: true, subject: true, topic: true, source: true, hidden: true, reportCount: true, flagReason: true },
  });
  const byId = new Map(qs.map((q) => [q.id, q]));
  return reports.map((r) => ({ ...r, question: byId.get(r.questionId) ?? null }));
}

// ------------------------------------------------------------------ retry wrong questions
/** A new mock made of the questions this attempt got wrong (or skipped, when nothing was wrong). */
export async function createRetryMock(attemptId: string): Promise<{ id: string | null; questions: number; error?: string }> {
  const attempt = await prisma.attempt.findUnique({ where: { id: attemptId } });
  if (!attempt) return { id: null, questions: 0, error: "attempt not found" };
  const mock = await prisma.mock.findUnique({ where: { id: attempt.mockId } });
  if (!mock) return { id: null, questions: 0, error: "mock not found" };
  const outcomes = (attempt.answers as unknown as QuestionOutcome[]) ?? [];
  let pick = outcomes.filter((o) => o.status === "wrong");
  if (pick.length === 0) pick = outcomes.filter((o) => o.status === "skipped");
  if (pick.length === 0) return { id: null, questions: 0, error: "nothing to retry — every answer was correct" };
  const live = new Set((await prisma.question.findMany({ where: { id: { in: pick.map((o) => o.qid) }, hidden: false }, select: { id: true } })).map((r) => r.id));
  const sections = ((mock.sections as unknown as MockSectionInfo[]) ?? []).map((s) => ({ ...s, ids: pick.filter((o) => o.sectionId === s.id && live.has(o.qid)).map((o) => o.qid) }));
  const used = sections.filter((s) => s.ids.length > 0);
  const ids = used.flatMap((s) => s.ids);
  if (ids.length === 0) return { id: null, questions: 0, error: "those questions are no longer available" };
  const perQ = mock.durationSec / Math.max(1, mock.questionIds.length);
  const created = await prisma.mock.create({
    data: {
      examSlug: mock.examSlug,
      type: "RETRY",
      title: `Retry wrong · ${mock.title}`.slice(0, 180),
      titleHi: `गलत प्रश्न दोबारा · ${mock.titleHi}`.slice(0, 180),
      questionIds: ids,
      sections: used.map(({ ids: x, ...s }) => ({ ...s, count: x.length })) as unknown as Prisma.InputJsonValue,
      papers: Prisma.JsonNull,
      durationSec: Math.max(120, Math.round((perQ * ids.length) / 60) * 60),
      topic: mock.topic,
      sourceRef: attempt.id,
    },
    select: { id: true },
  });
  return { id: created.id, questions: ids.length };
}

/** Cheap DB-backed throttle: true at most once per `minutes` per key. */
export async function acquireThrottle(key: string, minutes: number): Promise<boolean> {
  const k = `throttle:${key}`;
  const row = await prisma.setting.findUnique({ where: { key: k } });
  const last = typeof (row?.value as { at?: number } | null)?.at === "number" ? (row!.value as { at: number }).at : 0;
  if (Date.now() - last < minutes * 60_000) return false;
  await prisma.setting.upsert({ where: { key: k }, create: { key: k, value: { at: Date.now() } }, update: { value: { at: Date.now() } } });
  return true;
}

/** Rotating cursor so the daily cron covers every exam over a few runs. */
export async function nextExamBatch(size: number): Promise<string[]> {
  const k = "mockTopupCursor";
  const row = await prisma.setting.findUnique({ where: { key: k } });
  const start = typeof row?.value === "number" ? row.value : 0;
  const ordered = [...EXAMS].sort((a, b) => Number(Boolean(b.popular)) - Number(Boolean(a.popular))).map((e) => e.slug);
  const batch: string[] = [];
  for (let i = 0; i < Math.min(size, ordered.length); i++) batch.push(ordered[(start + i) % ordered.length]!);
  await prisma.setting.upsert({ where: { key: k }, create: { key: k, value: (start + size) % ordered.length }, update: { value: (start + size) % ordered.length } });
  return batch;
}
