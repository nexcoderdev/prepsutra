/**
 * Question bank + mock lifecycle (server only — uses Prisma).
 * Shared by apps/web (start mock, submit attempt, background top-up) and apps/admin (crons, PYQ import, review).
 */
import { Prisma } from "@prisma/client";
import { prisma } from "./client";
import { EXAMS, getExam, sectionForTopic, sectionSubjects, sectionTotals, idealSecondsPerQuestion, topicLabel } from "./exams";
import type { ExamDef } from "./exams/types";
import { aiConfigured, aiGenerate } from "./ai";
import { assembleMock, type PoolQuestion } from "./mock/assemble";
import { buildDailySpec, buildMockSpec, istDateKey, type MockRequest, type MockSpec } from "./mock/blueprint";
import { scoreAttempt, type AnswerInput, type KeyInfo, type MockSectionInfo } from "./mock/score";
import { fnv1a64, questionHash, type QuestionInput } from "./mock/validate";

export type QuestionSourceT = "PYQ" | "AI" | "VIDEO_TOPIC" | "SAMPLE";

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

/** Bank size per subject:topic (all sources). */
export async function bankCounts(): Promise<Map<string, number>> {
  const rows = await prisma.question.groupBy({ by: ["subject", "topic"], _count: { _all: true } });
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
    where: { subject: { in: subjects } },
    select: { id: true, subject: true, topic: true, examSlug: true, source: true, difficulty: true },
    orderBy: { createdAt: "desc" },
    take: 6000,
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

export async function createMock(examSlug: string, req: MockRequest, opts: { exclude?: string[]; seed?: number } = {}): Promise<CreateMockResult> {
  const exam = getExam(examSlug);
  if (!exam) return { id: null, questions: 0, expected: 0, shortfall: 0, error: "unknown exam" };
  const spec = buildMockSpec(exam, req);
  const pool = await poolFor(spec);
  const result = assembleMock(spec.blueprint, pool, {
    examSlug,
    familySlugs: familyOf(exam),
    exclude: opts.exclude,
    seed: opts.seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
  });
  const expected = spec.sections.reduce((n, s) => n + s.count, 0);
  const id = await persistMock(
    spec,
    result.sections.map((s) => s.questionIds),
  );
  if (!id) return { id: null, questions: 0, expected, shortfall: expected, error: "question bank is empty for this exam" };
  return { id, questions: result.questionIds.length, expected, shortfall: result.shortfall };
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

/** Mock for the test screen: questions WITHOUT answers or explanations. */
export async function getMockForTest(id: string) {
  const mock = await prisma.mock.findUnique({ where: { id } });
  if (!mock) return null;
  const rows = await prisma.question.findMany({ where: { id: { in: mock.questionIds } }, select: publicQuestionSelect });
  return { mock, questions: orderByIds(rows as PublicQuestion[], mock.questionIds) };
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
    select: { id: true, answerIndex: true, subject: true, topic: true, difficulty: true },
  });
  const keys = new Map<string, KeyInfo>(keyRows.map((k) => [k.id, { answerIndex: k.answerIndex, subject: k.subject, topic: k.topic, difficulty: k.difficulty }]));
  const sections = (mock.sections as unknown as MockSectionInfo[]) ?? [];
  const a = scoreAttempt(sections, mock.questionIds, keys, answers);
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
  return { attempt, mock, questions, totalAttempts: total, percentile };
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
  return prisma.question.count({ where: { subject: { in: subjects } } });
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

// ------------------------------------------------------------------ AI top-up
export const TOPUP_DEFAULTS = { perTopicMin: 8, multiplier: 3 };

export interface TopUpStats {
  exams: string[];
  calls: number;
  generated: number;
  inserted: number;
  dropped: number;
  errors: string[];
  skipped?: string;
}

/** Deficits for one exam: how many more questions each topic needs to reach its target. */
export function examDeficits(exam: ExamDef, counts: Map<string, number>, cfg = TOPUP_DEFAULTS) {
  const out: Array<{ subject: string; topic: string; have: number; target: number; sectionId: string }> = [];
  const seen = new Set<string>();
  for (const s of exam.sections) {
    const total = s.topics.reduce((n, t) => n + t.weight, 0) || 1;
    for (const t of s.topics) {
      const k = `${t.subject}:${t.topic}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const target = Math.max(cfg.perTopicMin, Math.ceil((t.weight / total) * s.questions * cfg.multiplier));
      const have = counts.get(k) ?? 0;
      if (have < target) out.push({ subject: t.subject, topic: t.topic, have, target, sectionId: s.id });
    }
  }
  return out.sort((a, b) => a.have / a.target - b.have / b.target);
}

export async function topUpExams(
  slugs: string[],
  opts: { budgetMs: number; maxCalls: number; perCall?: number },
): Promise<TopUpStats> {
  const stats: TopUpStats = { exams: [], calls: 0, generated: 0, inserted: 0, dropped: 0, errors: [] };
  if (!aiConfigured()) return { ...stats, skipped: "AI worker not configured (AI_WORKER_URL / AI_WORKER_KEY)" };
  const deadline = Date.now() + opts.budgetMs;
  const counts = await bankCounts();
  for (const slug of slugs) {
    const exam = getExam(slug);
    if (!exam) continue;
    stats.exams.push(slug);
    for (const d of examDeficits(exam, counts)) {
      if (Date.now() > deadline - 20_000 || stats.calls >= opts.maxCalls) return stats;
      stats.calls++;
      const want = Math.min(opts.perCall ?? 8, d.target - d.have);
      const r = await aiGenerate({ exam: exam.slug, examName: exam.name, subject: d.subject, topic: d.topic, count: want, pyqStyle: true }, Math.min(55_000, deadline - Date.now()));
      if (r.error) {
        stats.errors.push(`${slug}/${d.subject}:${d.topic}: ${r.error}`);
        continue;
      }
      stats.generated += r.questions.length;
      stats.dropped += r.dropped;
      const ideal = idealSecondsPerQuestion(exam, d.sectionId);
      const ins = await insertQuestions(
        r.questions.map((q) => ({ ...q, idealTimeSec: q.idealTimeSec ?? ideal, examSlug: exam.slug, subject: d.subject, topic: d.topic, source: "AI", pyqStyle: true, verified: false })),
      );
      stats.inserted += ins.inserted;
      counts.set(`${d.subject}:${d.topic}`, d.have + ins.inserted);
    }
  }
  return stats;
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
