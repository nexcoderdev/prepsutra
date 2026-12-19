import { describe, expect, it } from "vitest";
import { normalizeAnswerIndex, questionHash, stripOptionLabel, unwrapQuestionList, validateGenerated } from "@tk/db/mock";

const good = {
  questionEn: "What is 10% of 250?",
  questionHi: "250 का 10% कितना है?",
  optionsEn: ["A) 25", "B) 20", "C) 2.5", "D) 50"],
  optionsHi: ["25", "20", "2.5", "50"],
  answerIndex: 0,
  explanationEn: "250 × 10/100 = 25",
  explanationHi: "250 × 10/100 = 25",
  wrongReasonsEn: ["", "20 is 8%", "2.5 is 1%", "50 is 20%"],
  difficulty: "easy",
};

describe("AI JSON validation", () => {
  it("accepts a well-formed bilingual MCQ and strips option labels", () => {
    const r = validateGenerated({ questions: [good] });
    expect(r.dropped).toEqual([]);
    expect(r.valid[0]!.optionsEn).toEqual(["25", "20", "2.5", "50"]);
    expect(r.valid[0]!.difficulty).toBe("EASY");
    expect(r.valid[0]!.wrongReasonsHi).toEqual(["", "", "", ""]);
  });

  it("drops items with wrong shape", () => {
    const r = validateGenerated([
      { ...good, optionsEn: ["1", "2", "3"] },
      { ...good, answerIndex: 4 },
      { ...good, questionHi: "" },
      { ...good, optionsEn: ["x", "x", "y", "z"] },
      { ...good, explanationEn: "", explanationHi: "" },
      "nonsense",
      good,
    ]);
    expect(r.valid).toHaveLength(1);
    expect(r.dropped.map((d) => d.index)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("drops duplicates inside one batch", () => {
    const r = validateGenerated([good, { ...good, optionsEn: ["50", "2.5", "20", "25"], answerIndex: 3 }]);
    expect(r.valid).toHaveLength(1);
    expect(r.dropped[0]!.reason).toMatch(/duplicate/);
  });

  it("unwraps common envelope shapes and JSON strings", () => {
    expect(unwrapQuestionList(JSON.stringify({ data: [good] }))).toHaveLength(1);
    expect(unwrapQuestionList(good)).toHaveLength(1);
    expect(unwrapQuestionList("not json")).toHaveLength(0);
  });

  it("normalises answer indices", () => {
    expect(normalizeAnswerIndex("C")).toBe(2);
    expect(normalizeAnswerIndex("(b)")).toBe(1);
    expect(normalizeAnswerIndex(4, true)).toBe(3);
    expect(normalizeAnswerIndex(4)).toBeNull();
    expect(normalizeAnswerIndex(1.5)).toBeNull();
  });

  it("hash ignores option order, case and punctuation", () => {
    const a = questionHash({ questionEn: "What is 10% of 250?", optionsEn: ["25", "20", "2.5", "50"] });
    const b = questionHash({ questionEn: "what is 10 % of 250", optionsEn: ["50", "2.5", "20", "25"] });
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(stripOptionLabel("(d) Lucknow")).toBe("Lucknow");
  });
});
