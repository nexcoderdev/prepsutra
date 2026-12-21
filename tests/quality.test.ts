import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  assembleMock,
  buildMockSpec,
  ensureQuestionMark,
  figureIssue,
  isVisualTopic,
  liveLayout,
  normalizeText,
  qualityIssue,
  repairLatex,
  restoreLineBreaks,
  truncationIssue,
  validateGenerated,
  validateQuestion,
  type PoolQuestion,
} from "@tk/db/mock";
import { mathToPlain, splitMath, wrapNonLatinInMath } from "@tk/db/math";
import { getExam } from "@tk/db/exams";
import worker from "../workers/prepsutra-ai/worker.js";
import { SAMPLE_QUESTIONS } from "../packages/db/prisma/sample-questions";

function base(over: Record<string, unknown> = {}) {
  return {
    questionEn: "What is 25% of 480?",
    questionHi: "480 का 25% कितना है?",
    optionsEn: ["100", "120", "140", "160"],
    optionsHi: ["100", "120", "140", "160"],
    answerIndex: 1,
    explanationEn: "480 / 4 = 120",
    explanationHi: "480 / 4 = 120",
    ...over,
  };
}

describe("figure / image rules", () => {
  const bad = [
    "How many squares are there in the given figure?",
    "How many circles are there in the given figure?",
    "Count the number of triangles in the figure below.",
    "Select the mirror image of the given word when the mirror is placed at the right.",
    "A boy is standing in front of a mirror with a Rs 100 note. What will the image show?",
    "Study the following diagram and answer: how many doctors are singers?",
    "The pie chart shows the expenditure of a family. What is the share of rent?",
    "Which answer figure completes the question figure?",
    "दी गई आकृति में कितने त्रिभुज हैं?",
    "Study the given table and find the total sales in 2020.",
  ];
  const good = [
    "A concave mirror has a focal length of 20 cm. What is its radius of curvature?",
    "In a Venn diagram of a class, 40 like tea, 25 like coffee and 15 like both. How many like only tea?",
    "A square is cut along both its diagonals. How many triangles are formed?",
    "Find the four-figure number whose digits add to 10 and which is divisible by 9?",
    "Study the data:\\nYear 2019: 120\\nYear 2020: 150\\nYear 2021: 180\\nWhat is the average?".replace(/\\n/g, "\n"),
  ];
  it.each(bad)("rejects %s", (t) => expect(figureIssue(t)).not.toBe(""));
  it.each(good)("keeps %s", (t) => expect(figureIssue(t)).toBe(""));
  it("drops figure questions in the validator", () => {
    const r = validateQuestion(base({ questionEn: "How many squares are there in the given figure?", questionHi: "दी गई आकृति में कितने वर्ग हैं?" }));
    expect(r.ok).toBe(false);
  });
  it("marks picture-only topics", () => {
    expect(isVisualTopic("reasoning", "counting-figures")).toBe(true);
    expect(isVisualTopic("reasoning", "mirror-water")).toBe(true);
    expect(isVisualTopic("reasoning", "syllogism")).toBe(false);
  });
});

describe("truncation rules", () => {
  it.each([
    ["Pointing to a man, Riya says,", "en"],
    ["Pointing to a photograph, Riya says:", "en"],
    ["Statements: All pens are books. Some books are red. Conclusions:", "en"],
    ['He said, "The train leaves at', "en"],
    ["Which of the following is the", "en"],
    ["Find the value of (2 + 3", "en"],
    ["The value of $\\frac{1}{2 is", "en"],
    ["Short?", "en"],
    ["Statements: All cats are dogs. Conclusions: I. Some dogs are cats.", "en"],
  ] as const)("flags %s", (t, lang) => expect(truncationIssue(t, lang)).not.toBe(""));
  it.each([
    "World Environment Day is observed on:",
    "If the cost price is Rs 400 and the profit is 25%, the selling price is",
    "Statements:\nI. All pens are books.\nII. Some books are red.\nConclusions:\nI. Some pens are red.\nII. Some books are pens.",
    "The ratio of 3 to 5 is equal to",
  ])("keeps %s", (t) => expect(truncationIssue(t, "en")).toBe(""));
  it("adds a lost question mark to wh-questions only", () => {
    expect(ensureQuestionMark("What is the capital of India")).toBe("What is the capital of India?");
    expect(ensureQuestionMark("The capital of India is")).toBe("The capital of India is");
  });
  it("rejects truncated items but keeps the rest of a batch", () => {
    const v = validateGenerated({ questions: [base(), base({ questionEn: "Pointing to a man, Riya says,", questionHi: "एक आदमी की ओर इशारा करते हुए रिया कहती है," })] });
    expect(v.valid).toHaveLength(1);
    expect(v.dropped[0]!.reason).toMatch(/mid-sentence|label/);
  });
});

describe("newlines, quotes and LaTeX survive end to end", () => {
  it("keeps line breaks in multi-line statements", () => {
    const q = "Statements:\r\nI. All pens are books.\n\n\nII. Some books are red.\nConclusions:\nI. Some pens are red.\nII. No book is a pen.";
    const r = validateQuestion(base({ questionEn: q, questionHi: "कथन:\nI. सभी पेन किताबें हैं।\nII. कुछ किताबें लाल हैं।\nनिष्कर्ष:\nI. कुछ पेन लाल हैं।\nII. कोई किताब पेन नहीं है।" }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.q.questionEn).toBe("Statements:\nI. All pens are books.\n\nII. Some books are red.\nConclusions:\nI. Some pens are red.\nII. No book is a pen.");
  });
  it("turns literal backslash-n into newlines but keeps \\neq", () => {
    expect(normalizeText("Series:\\n2, 4, 8, ?", 100)).toBe("Series:\n2, 4, 8, ?");
    expect(normalizeText("$a \\neq b$", 100)).toBe("$a \\neq b$");
    expect(normalizeText('He said \\"hello\\"', 100)).toBe('He said "hello"');
  });
  it("repairs LaTeX eaten by JSON escapes (\\f, \\t, \\b, \\r)", () => {
    const mangled = JSON.parse('{"a":"$\\frac{1}{2} \\times 3 \\beta \\right)$"}').a as string;
    expect(mangled.includes("\f")).toBe(true);
    expect(repairLatex(mangled)).toBe("$\\frac{1}{2} \\times 3 \\beta \\right)$");
  });
  it("puts flattened syllogism lines back", () => {
    const t = restoreLineBreaks("Statements: I. All A are B. II. Some B are C. Conclusions: I. Some A are C. II. All C are B.");
    expect(t.split("\n")).toEqual(["Statements:", "I. All A are B.", "II. Some B are C.", "Conclusions:", "I. Some A are C.", "II. All C are B."]);
  });
  it("rejects unbalanced math", () => {
    expect(qualityIssue({ ...base(), optionsEn: ["$\\frac{1}{2}", "1", "2", "3"] })).toMatch(/math/);
  });
});

describe("splitMath (KaTeX input)", () => {
  it("splits inline and display math", () => {
    const p = splitMath("Find $\\frac{3}{4}$ of 80 and $$x^2$$ done");
    expect(p.map((x) => x.kind)).toEqual(["text", "math", "text", "math", "text"]);
    expect(p[1]).toEqual({ kind: "math", value: "\\frac{3}{4}", display: false });
    expect(p[3]).toEqual({ kind: "math", value: "x^2", display: true });
  });
  it("supports \\( \\) and \\[ \\]", () => {
    expect(splitMath("a \\(x+1\\) b \\[y\\]").filter((x) => x.kind === "math")).toHaveLength(2);
  });
  it("leaves prices and lone dollars as text", () => {
    expect(splitMath("It costs $5 and $10 today").every((x) => x.kind === "text")).toBe(true);
    expect(splitMath("Rs 500 only").every((x) => x.kind === "text")).toBe(true);
    expect(splitMath("price \\$5").map((x) => x.value).join("")).toBe("price $5");
  });
  it("wraps Hindi inside math in \\text{}", () => {
    expect(wrapNonLatinInMath("x = 5 मीटर")).toBe("x = 5 \\text{मीटर}");
  });
  it("makes a readable plain-text preview", () => {
    expect(mathToPlain("Find $\\frac{3}{4} \\times 8$")).toBe("Find 3/4 × 8");
  });
});

describe("full-count assembly", () => {
  it("fills short topics from the section, then from SAMPLE questions, to the exact count", () => {
    const exam = getExam("ssc-cgl")!;
    const spec = buildMockSpec(exam, { type: "AI_MIX" });
    const pool: PoolQuestion[] = [];
    let id = 0;
    // Only 2 questions per topic for the first topic of each section + plenty of SAMPLE questions in the subjects.
    for (const s of exam.sections) {
      const t = s.topics[0]!;
      for (let i = 0; i < 2; i++) pool.push({ id: `a${id++}`, subject: t.subject, topic: t.topic, examSlug: "ssc-cgl", source: "AI", difficulty: "MEDIUM" });
      const subjects = [...new Set(s.topics.map((x) => x.subject))];
      for (let i = 0; i < s.questions; i++) pool.push({ id: `s${id++}`, subject: subjects[i % subjects.length]!, topic: "anything", examSlug: null, source: "SAMPLE", difficulty: "EASY" });
    }
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 7 });
    expect(r.shortfall).toBe(0);
    expect(r.questionIds).toHaveLength(spec.sections.reduce((n, s) => n + s.count, 0));
    expect(new Set(r.questionIds).size).toBe(r.questionIds.length);
  });
  it("allocates figure topics again (filled by generated GEN questions) and uses GEN only as the final fill", () => {
    const exam = getExam("ssc-cgl")!;
    const spec = buildMockSpec(exam, { type: "AI_MIX" });
    const pool: PoolQuestion[] = [];
    let id = 0;
    for (const s of exam.sections)
      for (const t of s.topics) {
        // figure topics only exist as GEN; text topics have AI and GEN
        if (!isVisualTopic(t.subject, t.topic)) for (let i = 0; i < 30; i++) pool.push({ id: `a${id++}`, subject: t.subject, topic: t.topic, examSlug: "ssc-cgl", source: "AI", difficulty: "MEDIUM" });
        for (let i = 0; i < 30; i++) pool.push({ id: `g${id++}`, subject: t.subject, topic: t.topic, examSlug: null, source: "GEN", difficulty: "MEDIUM" });
      }
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 3 });
    const byId = new Map(pool.map((q) => [q.id, q]));
    const picked = r.questionIds.map((x) => byId.get(x)!);
    expect(r.shortfall).toBe(0);
    expect(picked.some((q) => isVisualTopic(q.subject, q.topic))).toBe(true);
    // every GEN pick is a figure topic: text topics had unseen AI questions, so GEN was never needed there
    expect(picked.filter((q) => q.source === "GEN").every((q) => isVisualTopic(q.subject, q.topic))).toBe(true);
  });
  it("prefers unseen generated questions over already-seen AI ones", () => {
    const exam = getExam("ssc-cgl")!;
    const spec = buildMockSpec(exam, { type: "TOPIC", topics: [{ subject: "quant", topic: "percentage" }], count: 10 });
    const pool: PoolQuestion[] = [];
    for (let i = 0; i < 10; i++) pool.push({ id: `seen${i}`, subject: "quant", topic: "percentage", examSlug: "ssc-cgl", source: "AI", difficulty: "MEDIUM" });
    for (let i = 0; i < 10; i++) pool.push({ id: `gen${i}`, subject: "quant", topic: "percentage", examSlug: null, source: "GEN", difficulty: "MEDIUM" });
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 5, exclude: pool.filter((q) => q.id.startsWith("seen")).map((q) => q.id) });
    expect(r.questionIds.every((x) => x.startsWith("gen"))).toBe(true);
  });
  it("liveLayout drops hidden questions and recounts sections", () => {
    const sections = [
      { id: "a", name: "A", nameHi: "A", count: 3, marks: 2, negative: 0.5 },
      { id: "b", name: "B", nameHi: "B", count: 2, marks: 2, negative: 0.5 },
    ];
    const l = liveLayout(sections, ["1", "2", "3", "4", "5"], new Set(["1", "3", "4", "5"]));
    expect(l.ids).toEqual(["1", "3", "4", "5"]);
    expect(l.sections.map((s) => s.count)).toEqual([2, 2]);
    const l2 = liveLayout(sections, ["1", "2", "3", "4", "5"], new Set(["4"]));
    expect(l2.sections.map((s) => s.id)).toEqual(["b"]);
  });
});

describe("worker text handling (no regex backslashes)", () => {
  const T = worker._test;
  it("parses model JSON with single-backslash LaTeX", () => {
    const raw = '{"questions":[{"q":"Find $\\frac{3}{4} \\times 8$, $\\sqrt{16}$, $a \\neq b$\\nnext line \\"q\\" 50\\%"}]}';
    const o = T.extractJson(raw) as { questions: Array<{ q: string }> };
    expect(o.questions[0]!.q).toBe('Find $\\frac{3}{4} \\times 8$, $\\sqrt{16}$, $a \\neq b$\nnext line "q" 50\\%');
  });
  it("salvages complete questions from a reply cut off by max_tokens", () => {
    const raw = '{"questions":[{"a":1},{"a":2},{"a":3,"b":"cut';
    expect(T.extractJson(raw)).toEqual([{ a: 1 }, { a: 2 }]);
  });
  it("keeps line breaks and repairs mangled LaTeX", () => {
    expect(T.clean("Statements:\\nI. A\\nII. B", 200)).toBe("Statements:\nI. A\nII. B");
    expect(T.repairLatex("\frac{1}{2}")).toBe("\\frac{1}{2}");
  });
  it("applies the same figure / truncation rules", () => {
    expect(T.figureIssue("How many squares are there in the given figure?")).not.toBe("");
    expect(T.figureIssue("A concave mirror has a focal length of 20 cm. What is its radius?")).toBe("");
    expect(T.truncationIssue("Pointing to a man, Riya says,", "en")).not.toBe("");
    expect(T.truncationIssue("World Environment Day is observed on:", "en")).toBe("");
  });
  it("worker source still has zero backslashes", () => {
    const src = readFileSync(new URL("../workers/prepsutra-ai/worker.js", import.meta.url), "utf8");
    expect(src.includes(String.fromCharCode(92))).toBe(false);
  });
});

describe("hand-written SAMPLE questions", () => {
  it("all pass the quality rules (or are knowingly on picture-only topics)", () => {
    const bad = SAMPLE_QUESTIONS.filter((q) => !isVisualTopic(q.subject, q.topic) && qualityIssue(q)).map((q) => `${q.questionEn} -> ${qualityIssue(q)}`);
    expect(bad).toEqual([]);
  });
});
