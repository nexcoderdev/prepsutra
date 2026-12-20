/**
 * Pure scoring of an attempt: marks, negative marking, accuracy, section-wise and topic-wise analysis.
 * The server is authoritative (answer keys never reach the test screen).
 */

export interface MockSectionInfo {
  id: string;
  name: string;
  nameHi: string;
  count: number;
  marks: number;
  negative: number;
  qualifying?: boolean;
}

export interface AnswerInput {
  qid: string;
  choice: number | null;
  timeMs: number;
  marked?: boolean;
  visited?: boolean;
}

export interface KeyInfo {
  answerIndex: number;
  subject: string;
  topic: string;
  difficulty: string;
}

export interface QuestionOutcome {
  qid: string;
  sectionId: string;
  choice: number | null;
  correctIndex: number;
  status: "correct" | "wrong" | "skipped";
  marks: number;
  timeSec: number;
  marked: boolean;
  visited: boolean;
}

export interface SectionAnalysis {
  id: string;
  name: string;
  nameHi: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  score: number;
  maxScore: number;
  accuracy: number;
  timeSec: number;
  qualifying: boolean;
}

export interface TopicAnalysis {
  subject: string;
  topic: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy: number;
  timeSec: number;
}

export interface AttemptAnalysis {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  attempted: number;
  accuracy: number;
  negativeMarks: number;
  timeTakenSec: number;
  sections: SectionAnalysis[];
  topics: TopicAnalysis[];
  outcomes: QuestionOutcome[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Map each question id of a mock to its section using the section counts in order. */
export function sectionOfIndex(sections: MockSectionInfo[], questionIds: string[]): Map<string, MockSectionInfo> {
  const map = new Map<string, MockSectionInfo>();
  let i = 0;
  for (const s of sections) {
    for (let n = 0; n < s.count && i < questionIds.length; n++, i++) map.set(questionIds[i]!, s);
  }
  // Defensive: any leftover ids belong to the last section.
  const last = sections[sections.length - 1];
  for (; i < questionIds.length && last; i++) map.set(questionIds[i]!, last);
  return map;
}

/** Clamp a client-reported time to something sane (0 .. 30 min per question). */
export function clampTimeMs(ms: unknown): number {
  const n = Number(ms);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 30 * 60 * 1000);
}

export function scoreAttempt(
  sections: MockSectionInfo[],
  questionIds: string[],
  keys: Map<string, KeyInfo>,
  answers: AnswerInput[],
): AttemptAnalysis {
  const secOf = sectionOfIndex(sections, questionIds);
  const byQid = new Map<string, AnswerInput>();
  for (const a of answers) if (a && typeof a.qid === "string" && secOf.has(a.qid)) byQid.set(a.qid, a);

  const secStats = new Map<string, SectionAnalysis>(
    sections.map((s) => [
      s.id,
      { id: s.id, name: s.name, nameHi: s.nameHi, total: 0, correct: 0, wrong: 0, skipped: 0, score: 0, maxScore: 0, accuracy: 0, timeSec: 0, qualifying: Boolean(s.qualifying) },
    ]),
  );
  const topicStats = new Map<string, TopicAnalysis>();
  const outcomes: QuestionOutcome[] = [];
  let negativeMarks = 0;

  for (const qid of questionIds) {
    const sec = secOf.get(qid)!;
    const key = keys.get(qid);
    const a = byQid.get(qid);
    const timeSec = Math.round(clampTimeMs(a?.timeMs) / 1000);
    const st = secStats.get(sec.id)!;
    st.total++;
    st.maxScore += sec.marks;
    st.timeSec += timeSec;
    const choice = a && Number.isInteger(a.choice) && (a.choice as number) >= 0 && (a.choice as number) <= 3 ? (a.choice as number) : null;
    let status: QuestionOutcome["status"] = "skipped";
    let marks = 0;
    if (key && choice !== null) {
      if (choice === key.answerIndex) {
        status = "correct";
        marks = sec.marks;
      } else {
        status = "wrong";
        marks = -sec.negative;
        negativeMarks += sec.negative;
      }
    }
    st[status]++;
    st.score += marks;
    if (key) {
      const tk = `${key.subject}:${key.topic}`;
      const t = topicStats.get(tk) ?? { subject: key.subject, topic: key.topic, total: 0, correct: 0, wrong: 0, skipped: 0, accuracy: 0, timeSec: 0 };
      t.total++;
      t[status]++;
      t.timeSec += timeSec;
      topicStats.set(tk, t);
    }
    outcomes.push({
      qid,
      sectionId: sec.id,
      choice,
      correctIndex: key?.answerIndex ?? -1,
      status,
      marks: r2(marks),
      timeSec,
      marked: Boolean(a?.marked),
      visited: Boolean(a?.visited ?? a),
    });
  }

  const sectionsOut = [...secStats.values()].map((s) => ({
    ...s,
    score: r2(s.score),
    maxScore: r2(s.maxScore),
    accuracy: s.correct + s.wrong ? r2((s.correct / (s.correct + s.wrong)) * 100) : 0,
  }));
  const topics = [...topicStats.values()]
    .map((t) => ({ ...t, accuracy: t.correct + t.wrong ? r2((t.correct / (t.correct + t.wrong)) * 100) : 0 }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
  const correct = outcomes.filter((o) => o.status === "correct").length;
  const wrong = outcomes.filter((o) => o.status === "wrong").length;
  const merit = sectionsOut.some((s) => !s.qualifying) ? sectionsOut.filter((s) => !s.qualifying) : sectionsOut;
  return {
    // Qualifying sections (CSAT, LIC AAO English) are reported but not added to the merit score.
    score: r2(merit.reduce((n, s) => n + s.score, 0)),
    maxScore: r2(merit.reduce((n, s) => n + s.maxScore, 0)),
    correct,
    wrong,
    skipped: outcomes.length - correct - wrong,
    attempted: correct + wrong,
    accuracy: correct + wrong ? r2((correct / (correct + wrong)) * 100) : 0,
    negativeMarks: r2(negativeMarks),
    timeTakenSec: outcomes.reduce((n, o) => n + o.timeSec, 0),
    sections: sectionsOut,
    topics,
    outcomes,
  };
}

/**
 * The questions a mock still shows: drop ids not in `present` (deleted or hidden) and recount each section,
 * keeping the original order so section boundaries stay right.
 */
export function liveLayout(sections: MockSectionInfo[], questionIds: string[], present: Set<string>): { ids: string[]; sections: MockSectionInfo[] } {
  const secOf = sectionOfIndex(sections, questionIds);
  const ids = questionIds.filter((id) => present.has(id));
  const out = sections
    .map((s) => ({ ...s, count: ids.filter((id) => secOf.get(id)?.id === s.id).length }))
    .filter((s) => s.count > 0);
  // keep ids grouped in section order (they already are, unless sections repeat)
  const order = new Map(out.map((s, i) => [s.id, i]));
  const sorted = [...ids].sort((a, b) => (order.get(secOf.get(a)!.id) ?? 0) - (order.get(secOf.get(b)!.id) ?? 0));
  return { ids: sorted, sections: out };
}
