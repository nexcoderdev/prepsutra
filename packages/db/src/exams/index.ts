import { EXAMS } from "./registry";
import { EXAM_CATEGORIES, type ExamDef, type ExamPaper, type ExamSection, type ExamSummary } from "./types";
import { isKnownTopic, topicLabel, type SubjectKey } from "./topics";

export * from "./types";
export * from "./topics";
export { EXAMS, EXAM_SLUGS } from "./registry";

const BY_SLUG = new Map(EXAMS.map((e) => [e.slug, e]));

export function getExam(slug: string): ExamDef | undefined {
  return BY_SLUG.get(slug);
}

export function sectionTotals(sections: Pick<ExamSection, "questions" | "marks">[]) {
  return sections.reduce(
    (acc, s) => ({ questions: acc.questions + s.questions, marks: Math.round((acc.marks + s.questions * s.marks) * 100) / 100 }),
    { questions: 0, marks: 0 },
  );
}

export function examSummary(e: ExamDef): ExamSummary {
  const t = sectionTotals(e.sections);
  return {
    slug: e.slug,
    name: e.name,
    nameHi: e.nameHi,
    short: e.short,
    category: e.category,
    totalQuestions: t.questions,
    totalMarks: t.marks,
    durationMin: e.durationMin,
    hasNegative: e.sections.some((s) => s.negative > 0),
    popular: Boolean(e.popular),
    keywords: e.keywords,
  };
}

export function listExamSummaries(): ExamSummary[] {
  return EXAMS.map(examSummary);
}

export function categoryLabel(key: string) {
  return EXAM_CATEGORIES.find((c) => c.key === key) ?? { key, en: key, hi: key };
}

/** Syllabus lines for a section: topic names (deduped, in weight order) + extra notification lines. */
export function sectionSyllabus(s: ExamSection): { en: string[]; hi: string[] } {
  const seen = new Set<string>();
  const en: string[] = [];
  const hi: string[] = [];
  for (const t of [...s.topics].sort((a, b) => b.weight - a.weight)) {
    const k = `${t.subject}:${t.topic}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const l = topicLabel(t.subject, t.topic);
    en.push(l.en);
    hi.push(l.hi);
  }
  return { en: [...en, ...(s.syllabusExtra ?? [])], hi: [...hi, ...(s.syllabusExtraHi ?? [])] };
}

/** Distinct subjects a section draws from. */
export function sectionSubjects(s: ExamSection): SubjectKey[] {
  return [...new Set(s.topics.map((t) => t.subject))];
}

/** Papers for an exam: declared papers, or one paper covering every section with the exam duration. */
export function examPapers(e: ExamDef): ExamPaper[] {
  if (e.papers?.length) return e.papers;
  return [{ id: "main", name: e.stage, nameHi: e.stageHi, timeMin: e.durationMin, sectionIds: e.sections.map((s) => s.id) }];
}

/** Ideal seconds per question in a section = paper time / questions in that paper. */
export function idealSecondsPerQuestion(e: ExamDef, sectionId: string): number {
  const paper = examPapers(e).find((p) => p.sectionIds.includes(sectionId));
  if (!paper) return Math.round((e.durationMin * 60) / Math.max(1, sectionTotals(e.sections).questions));
  const qs = e.sections.filter((s) => paper.sectionIds.includes(s.id)).reduce((n, s) => n + s.questions, 0);
  return Math.max(10, Math.round((paper.timeMin * 60) / Math.max(1, qs)));
}

/** Find which section (and its marking) of an exam covers a subject/topic. */
export function sectionForTopic(e: ExamDef, subject: string, topic?: string): ExamSection | undefined {
  return (
    e.sections.find((s) => s.topics.some((t) => t.subject === subject && (!topic || t.topic === topic))) ??
    e.sections.find((s) => s.topics.some((t) => t.subject === subject))
  );
}

/** Registry self-check (used by tests and the seed). Returns a list of problems; empty = OK. */
export function validateRegistry(exams: ExamDef[] = EXAMS): string[] {
  const problems: string[] = [];
  const slugs = new Set<string>();
  for (const e of exams) {
    if (slugs.has(e.slug)) problems.push(`duplicate slug ${e.slug}`);
    slugs.add(e.slug);
    if (!/^[a-z0-9-]+$/.test(e.slug)) problems.push(`bad slug ${e.slug}`);
    if (!e.officialSite.startsWith("https://")) problems.push(`${e.slug}: official site must be https`);
    if (e.durationMin <= 0) problems.push(`${e.slug}: duration`);
    const ids = new Set<string>();
    for (const s of e.sections) {
      if (ids.has(s.id)) problems.push(`${e.slug}: duplicate section ${s.id}`);
      ids.add(s.id);
      if (s.questions <= 0 || s.marks <= 0 || s.negative < 0) problems.push(`${e.slug}/${s.id}: marking`);
      if (s.topics.length === 0) problems.push(`${e.slug}/${s.id}: no topics`);
      for (const t of s.topics) {
        if (!isKnownTopic(t.subject, t.topic)) problems.push(`${e.slug}/${s.id}: unknown topic ${t.subject}:${t.topic}`);
        if (!(t.weight > 0)) problems.push(`${e.slug}/${s.id}: weight`);
      }
    }
    if (e.papers) {
      const covered = e.papers.flatMap((p) => p.sectionIds);
      for (const id of ids) if (covered.filter((c) => c === id).length !== 1) problems.push(`${e.slug}: section ${id} must be in exactly one paper`);
      for (const c of covered) if (!ids.has(c)) problems.push(`${e.slug}: paper references unknown section ${c}`);
      const sum = e.papers.reduce((n, p) => n + p.timeMin, 0);
      if (sum !== e.durationMin) problems.push(`${e.slug}: papers total ${sum} != duration ${e.durationMin}`);
    }
    if (e.strategyEn.length !== e.strategyHi.length) problems.push(`${e.slug}: strategy en/hi length mismatch`);
  }
  return problems;
}
