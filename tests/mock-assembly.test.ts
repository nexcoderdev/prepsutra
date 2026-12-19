import { describe, expect, it } from "vitest";
import { allocate, assembleMock, buildDailySpec, buildMockSpec, istDateKey, rng, type PoolQuestion } from "@tk/db/mock";
import { getExam } from "@tk/db/exams";

function makePool(spec: { subject: string; topic: string; n: number; source?: PoolQuestion["source"]; examSlug?: string | null }[]): PoolQuestion[] {
  const out: PoolQuestion[] = [];
  let id = 0;
  for (const s of spec) {
    for (let i = 0; i < s.n; i++) {
      out.push({
        id: `q${id++}`,
        subject: s.subject,
        topic: s.topic,
        examSlug: s.examSlug ?? null,
        source: s.source ?? "AI",
        difficulty: (["EASY", "MEDIUM", "HARD"] as const)[i % 3]!,
      });
    }
  }
  return out;
}

/** A pool with `per` questions for every topic used by an exam. */
function poolForExam(slug: string, per: number, source: PoolQuestion["source"] = "AI"): PoolQuestion[] {
  const exam = getExam(slug)!;
  const keys = new Map<string, { subject: string; topic: string }>();
  for (const s of exam.sections) for (const t of s.topics) keys.set(`${t.subject}:${t.topic}`, t);
  return makePool([...keys.values()].map((k) => ({ ...k, n: per, source, examSlug: slug })));
}

describe("allocate", () => {
  it("always sums to the requested count", () => {
    const r = rng(42);
    for (let count = 0; count < 60; count++) {
      const parts = allocate([3, 1, 2, 0.5, 4], count, r);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(count);
      expect(parts.every((p) => p >= 0)).toBe(true);
    }
  });

  it("follows the weights when the count is large", () => {
    const parts = allocate([1, 3], 400, rng(1));
    expect(parts).toEqual([100, 300]);
  });

  it("treats all-zero weights as equal", () => {
    expect(allocate([0, 0], 4, rng(3))).toEqual([2, 2]);
  });
});

describe("assembleMock", () => {
  it("builds a full SSC CGL mock in the official pattern with unique ids", () => {
    const exam = getExam("ssc-cgl")!;
    const spec = buildMockSpec(exam, { type: "AI_MIX" });
    const pool = poolForExam("ssc-cgl", 10);
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 7 });
    expect(r.questionIds).toHaveLength(100);
    expect(new Set(r.questionIds).size).toBe(100);
    expect(r.sections.map((s) => s.questionIds.length)).toEqual([25, 25, 25, 25]);
    expect(r.shortfall).toBe(0);
    // Section questions come only from that section's subjects
    const byId = new Map(pool.map((q) => [q.id, q]));
    const quantSection = r.sections.find((s) => s.id === "quant")!;
    expect(quantSection.questionIds.every((id) => byId.get(id)!.subject === "quant")).toBe(true);
  });

  it("is deterministic for a seed and different across seeds", () => {
    const spec = buildMockSpec(getExam("ssc-chsl")!, { type: "AI_MIX" });
    const pool = poolForExam("ssc-chsl", 8);
    const a = assembleMock(spec.blueprint, pool, { examSlug: "ssc-chsl", seed: 11 }).questionIds;
    const b = assembleMock(spec.blueprint, pool, { examSlug: "ssc-chsl", seed: 11 }).questionIds;
    const c = assembleMock(spec.blueprint, pool, { examSlug: "ssc-chsl", seed: 12 }).questionIds;
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it("avoids questions the user has already seen while unseen ones exist", () => {
    const spec = buildMockSpec(getExam("ssc-cgl")!, { type: "SECTIONAL", sectionId: "quant" });
    const pool = poolForExam("ssc-cgl", 6).filter((q) => q.subject === "quant");
    const first = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 1 });
    const second = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 2, exclude: first.questionIds });
    const overlap = second.questionIds.filter((id) => first.questionIds.includes(id));
    expect(second.questionIds).toHaveLength(25);
    expect(overlap).toHaveLength(0);
    expect(second.reusedSeen).toBe(0);
  });

  it("falls back to seen questions and reports shortfall when the bank is small", () => {
    const spec = buildMockSpec(getExam("ssc-cgl")!, { type: "SECTIONAL", sectionId: "english" });
    const pool = makePool([{ subject: "english", topic: "synonyms", n: 10 }]);
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 3, exclude: pool.slice(0, 5).map((q) => q.id) });
    expect(r.questionIds).toHaveLength(10);
    expect(r.shortfall).toBe(15);
    expect(r.reusedSeen).toBe(5);
  });

  it("mixes PYQ and AI questions when both exist", () => {
    const spec = buildMockSpec(getExam("ssc-cgl")!, { type: "AI_MIX" });
    const pool = [...poolForExam("ssc-cgl", 6, "PYQ"), ...poolForExam("ssc-cgl", 6, "AI").map((q) => ({ ...q, id: `ai-${q.id}` }))];
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 5, pyqShare: 0.3 });
    const byId = new Map(pool.map((q) => [q.id, q]));
    const pyq = r.questionIds.filter((id) => byId.get(id)!.source === "PYQ").length;
    expect(pyq).toBeGreaterThan(10);
    expect(pyq).toBeLessThan(60);
  });

  it("prefers questions written for the same exam", () => {
    const spec = buildMockSpec(getExam("ssc-cgl")!, { type: "TOPIC", topics: [{ subject: "quant", topic: "percentage" }], count: 10 });
    const pool = [
      ...makePool([{ subject: "quant", topic: "percentage", n: 10, examSlug: "ssc-cgl" }]),
      ...makePool([{ subject: "quant", topic: "percentage", n: 10, examSlug: "ibps-po" }]).map((q) => ({ ...q, id: `x${q.id}` })),
    ];
    const r = assembleMock(spec.blueprint, pool, { examSlug: "ssc-cgl", seed: 9 });
    const same = r.questionIds.filter((id) => !id.startsWith("x")).length;
    expect(same).toBeGreaterThanOrEqual(7);
  });
});

describe("mock specs", () => {
  it("sectional mock keeps section marking and proportional time", () => {
    const spec = buildMockSpec(getExam("ibps-po")!, { type: "SECTIONAL", sectionId: "quant" });
    expect(spec.sections).toHaveLength(1);
    expect(spec.sections[0]!.count).toBe(35);
    expect(spec.durationSec).toBe(20 * 60);
  });

  it("full mock keeps separately timed papers", () => {
    const spec = buildMockSpec(getExam("upsc-cse-prelims")!, { type: "AI_MIX" });
    expect(spec.papers?.map((p) => p.timeSec)).toEqual([7200, 7200]);
  });

  it("topic mock clamps the question count", () => {
    const spec = buildMockSpec(getExam("rrb-ntpc")!, { type: "TOPIC", topics: [{ subject: "quant", topic: "percentage" }], count: 500 });
    expect(spec.sections[0]!.count).toBe(50);
  });

  it("daily quiz has 10 questions and an IST date key", () => {
    expect(buildDailySpec("2026-12-18").sections[0]!.count).toBe(10);
    expect(istDateKey(new Date("2026-12-18T20:00:00Z"))).toBe("2026-12-19");
    expect(istDateKey(new Date("2026-12-18T10:00:00Z"))).toBe("2026-12-18");
  });
});
