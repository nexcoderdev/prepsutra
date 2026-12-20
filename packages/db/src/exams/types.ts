import type { SubjectKey } from "./topics";

export const EXAM_CATEGORIES = [
  { key: "ssc", en: "SSC", hi: "एसएससी" },
  { key: "railway", en: "Railway", hi: "रेलवे" },
  { key: "banking", en: "Banking", hi: "बैंकिंग" },
  { key: "insurance", en: "Insurance", hi: "बीमा" },
  { key: "upsc", en: "UPSC", hi: "यूपीएससी" },
  { key: "defence", en: "Defence", hi: "रक्षा" },
  { key: "up", en: "Uttar Pradesh", hi: "उत्तर प्रदेश" },
  { key: "teaching", en: "Teaching", hi: "शिक्षक" },
  { key: "police", en: "Police", hi: "पुलिस" },
] as const;
export type ExamCategory = (typeof EXAM_CATEGORIES)[number]["key"];

export interface TopicWeight {
  subject: SubjectKey;
  topic: string;
  weight: number;
}

export interface ExamSection {
  id: string;
  name: string;
  nameHi: string;
  questions: number;
  /** marks for a correct answer */
  marks: number;
  /** marks deducted for a wrong answer (0 = no negative marking) */
  negative: number;
  /** topic weights used to assemble mocks AND shown as the section syllabus */
  topics: TopicWeight[];
  /** extra syllabus lines from the notification that are not separate bank topics */
  syllabusExtra?: string[];
  syllabusExtraHi?: string[];
  qualifying?: boolean;
}

/** A separately-timed paper or sectional time limit (IBPS 20 min per section, UPSC GS/CSAT, CDS papers …). */
export interface ExamPaper {
  id: string;
  name: string;
  nameHi: string;
  timeMin: number;
  sectionIds: string[];
}

export interface ExamDef {
  slug: string;
  name: string;
  nameHi: string;
  short: string;
  category: ExamCategory;
  body: string;
  stage: string;
  stageHi: string;
  officialSite: string;
  durationMin: number;
  level: "10th" | "12th" | "Graduate" | "D.El.Ed/B.Ed";
  sections: ExamSection[];
  papers?: ExamPaper[];
  /** "official" when counts come straight from the notification; "indicative" when the board does not publish a split */
  patternBasis: "official" | "indicative";
  patternNote?: string;
  patternNoteHi?: string;
  strategyEn: string[];
  strategyHi: string[];
  keywords: string[];
  popular?: boolean;
  /** true only when the real exam gives candidates an on-screen calculator (none of the current exams do) */
  calculator?: boolean;
}

export interface ExamSummary {
  slug: string;
  name: string;
  nameHi: string;
  short: string;
  category: ExamCategory;
  totalQuestions: number;
  totalMarks: number;
  durationMin: number;
  hasNegative: boolean;
  popular: boolean;
  keywords: string[];
}
