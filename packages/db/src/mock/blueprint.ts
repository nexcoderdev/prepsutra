/** Pure: turn an exam + mock request into a mock spec (sections, marking, timing, topic weights). */
import { examPapers, idealSecondsPerQuestion, sectionForTopic, topicLabel } from "../exams";
import type { ExamDef, TopicWeight } from "../exams/types";
import type { BlueprintSection } from "./assemble";
import type { MockSectionInfo } from "./score";

export type MockKind = "PYQ" | "AI_MIX" | "TOPIC" | "SECTIONAL" | "TRENDING" | "DAILY" | "RETRY";

export interface MockPaperSpec {
  id: string;
  name: string;
  nameHi: string;
  timeSec: number;
  sectionIds: string[];
}

export interface MockSpec {
  examSlug: string;
  type: MockKind;
  title: string;
  titleHi: string;
  sections: MockSectionInfo[];
  blueprint: BlueprintSection[];
  durationSec: number;
  papers: MockPaperSpec[] | null;
  topic: string | null;
}

export type MockRequest =
  | { type: "AI_MIX" }
  | { type: "SECTIONAL"; sectionId: string }
  | { type: "TOPIC"; topics: Array<{ subject: string; topic: string }>; count?: number }
  | { type: "TRENDING"; subject: string; topic: string; topicName?: string; topicNameHi?: string; count?: number };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function buildMockSpec(exam: ExamDef, req: MockRequest): MockSpec {
  if (req.type === "AI_MIX") {
    const papers = examPapers(exam);
    return {
      examSlug: exam.slug,
      type: "AI_MIX",
      title: `${exam.short} · Full Mock`,
      titleHi: `${exam.short} · फुल मॉक`,
      sections: exam.sections.map((s) => ({ id: s.id, name: s.name, nameHi: s.nameHi, count: s.questions, marks: s.marks, negative: s.negative, qualifying: s.qualifying })),
      blueprint: exam.sections.map((s) => ({ id: s.id, count: s.questions, topics: s.topics })),
      durationSec: exam.durationMin * 60,
      papers: papers.length > 1 ? papers.map((p) => ({ id: p.id, name: p.name, nameHi: p.nameHi, timeSec: p.timeMin * 60, sectionIds: p.sectionIds })) : null,
      topic: null,
    };
  }
  if (req.type === "SECTIONAL") {
    const s = exam.sections.find((x) => x.id === req.sectionId) ?? exam.sections[0]!;
    const paper = examPapers(exam).find((p) => p.sectionIds.includes(s.id));
    const paperQs = paper ? exam.sections.filter((x) => paper.sectionIds.includes(x.id)).reduce((n, x) => n + x.questions, 0) : s.questions;
    const timeSec = paper ? Math.round((paper.timeMin * 60 * s.questions) / Math.max(1, paperQs)) : s.questions * idealSecondsPerQuestion(exam, s.id);
    return {
      examSlug: exam.slug,
      type: "SECTIONAL",
      title: `${exam.short} · Sectional: ${s.name}`,
      titleHi: `${exam.short} · सेक्शनल: ${s.nameHi}`,
      sections: [{ id: s.id, name: s.name, nameHi: s.nameHi, count: s.questions, marks: s.marks, negative: s.negative, qualifying: s.qualifying }],
      blueprint: [{ id: s.id, count: s.questions, topics: s.topics }],
      durationSec: Math.max(300, Math.round(timeSec / 60) * 60),
      papers: null,
      topic: null,
    };
  }
  const topics = req.type === "TOPIC" ? req.topics : [{ subject: req.subject, topic: req.topic }];
  const first = topics[0] ?? { subject: "quant", topic: "percentage" };
  const host = sectionForTopic(exam, first.subject, first.topic) ?? exam.sections[0]!;
  const count = clamp(Math.round(req.count ?? (req.type === "TRENDING" ? 10 : 20)), 5, 50);
  const per = idealSecondsPerQuestion(exam, host.id);
  const weights: TopicWeight[] = topics.map((t) => ({ subject: t.subject as TopicWeight["subject"], topic: t.topic, weight: 1 }));
  const names = topics.map((t) => topicLabel(t.subject, t.topic));
  const nameEn = req.type === "TRENDING" && req.topicName ? req.topicName : names.map((n) => n.en).slice(0, 3).join(", ");
  const nameHi = req.type === "TRENDING" && req.topicNameHi ? req.topicNameHi : names.map((n) => n.hi).slice(0, 3).join(", ");
  const sectionId = "topic";
  return {
    examSlug: exam.slug,
    type: req.type,
    title: `${exam.short} · ${req.type === "TRENDING" ? "Trending" : "Topic"}: ${nameEn}`,
    titleHi: `${exam.short} · ${req.type === "TRENDING" ? "ट्रेंडिंग" : "टॉपिक"}: ${nameHi}`,
    sections: [{ id: sectionId, name: nameEn, nameHi, count, marks: host.marks, negative: host.negative }],
    blueprint: [{ id: sectionId, count, topics: weights }],
    durationSec: Math.max(300, Math.round((count * per) / 60) * 60),
    papers: null,
    topic: topics.map((t) => `${t.subject}:${t.topic}`).join(","),
  };
}

/** Daily free quiz: 10 mixed questions, +1 / −0.25, 10 minutes. Same quiz for everyone on a given IST day. */
export function buildDailySpec(dateKey: string): MockSpec {
  const topics: TopicWeight[] = [
    { subject: "quant", topic: "percentage", weight: 1 },
    { subject: "quant", topic: "simplification", weight: 1 },
    { subject: "reasoning", topic: "analogy", weight: 1 },
    { subject: "reasoning", topic: "coding-decoding", weight: 1 },
    { subject: "english", topic: "synonyms", weight: 1 },
    { subject: "hindi", topic: "paryayvachi", weight: 1 },
    { subject: "ga", topic: "static-gk", weight: 1 },
    { subject: "history", topic: "modern", weight: 1 },
    { subject: "polity", topic: "constitution", weight: 1 },
    { subject: "science", topic: "biology", weight: 1 },
  ];
  return {
    examSlug: "daily",
    type: "DAILY",
    title: `Daily Free Quiz · ${dateKey}`,
    titleHi: `आज की फ्री क्विज़ · ${dateKey}`,
    sections: [{ id: "daily", name: "Mixed", nameHi: "मिश्रित", count: 10, marks: 1, negative: 0.25 }],
    blueprint: [{ id: "daily", count: 10, topics }],
    durationSec: 600,
    papers: null,
    topic: null,
  };
}

/** Today's date key in IST (YYYY-MM-DD). */
export function istDateKey(d: Date = new Date()): string {
  const ist = new Date(d.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}
