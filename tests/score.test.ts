import { describe, expect, it } from "vitest";
import { scoreAttempt, type KeyInfo, type MockSectionInfo } from "@tk/db/mock";

const sections: MockSectionInfo[] = [
  { id: "a", name: "A", nameHi: "A", count: 2, marks: 2, negative: 0.5 },
  { id: "b", name: "B", nameHi: "B", count: 2, marks: 1, negative: 0, qualifying: true },
];
const ids = ["q1", "q2", "q3", "q4"];
const keys = new Map<string, KeyInfo>(ids.map((id, i) => [id, { answerIndex: i % 4, subject: i < 2 ? "quant" : "english", topic: i < 2 ? "percentage" : "synonyms", difficulty: "EASY" }]));

describe("scoreAttempt", () => {
  it("applies marks, negative marking and excludes qualifying sections from merit", () => {
    const r = scoreAttempt(sections, ids, keys, [
      { qid: "q1", choice: 0, timeMs: 20_000 },
      { qid: "q2", choice: 3, timeMs: 10_000 },
      { qid: "q3", choice: 2, timeMs: 5_000 },
      { qid: "q4", choice: null, timeMs: 1_000 },
    ]);
    expect(r.correct).toBe(2);
    expect(r.wrong).toBe(1);
    expect(r.skipped).toBe(1);
    expect(r.negativeMarks).toBe(0.5);
    expect(r.sections[0]!.score).toBe(1.5);
    expect(r.sections[1]!.score).toBe(1);
    expect(r.score).toBe(1.5); // qualifying section B not added
    expect(r.maxScore).toBe(4);
    expect(r.accuracy).toBeCloseTo(66.67, 1);
    expect(r.timeTakenSec).toBe(36);
    expect(r.outcomes.map((o) => o.status)).toEqual(["correct", "wrong", "correct", "skipped"]);
  });

  it("ignores unknown qids, bad choices and absurd times", () => {
    const r = scoreAttempt(sections, ids, keys, [
      { qid: "zzz", choice: 1, timeMs: 1000 },
      { qid: "q1", choice: 7, timeMs: -5 },
      { qid: "q2", choice: 1, timeMs: 10 ** 12 },
    ]);
    expect(r.outcomes[0]!.status).toBe("skipped");
    expect(r.outcomes[1]!.status).toBe("correct");
    expect(r.outcomes[1]!.timeSec).toBe(1800);
  });

  it("weakest topics come first", () => {
    const r = scoreAttempt(sections, ids, keys, [
      { qid: "q1", choice: 1, timeMs: 1 },
      { qid: "q3", choice: 2, timeMs: 1 },
    ]);
    expect(r.topics[0]!.topic).toBe("percentage");
  });
});
