import { describe, expect, it } from "vitest";
import { EXAMS, examPapers, getExam, idealSecondsPerQuestion, sectionTotals, validateRegistry } from "@tk/db/exams";

describe("exam registry", () => {
  it("has no structural problems", () => {
    expect(validateRegistry()).toEqual([]);
  });

  it("covers every exam family the product promises", () => {
    const required = [
      "ssc-cgl", "ssc-chsl", "ssc-mts", "ssc-gd", "ssc-cpo", "ssc-steno",
      "rrb-ntpc", "rrb-group-d", "rrb-alp", "rrb-je",
      "ibps-po", "ibps-clerk", "ibps-rrb-po", "ibps-rrb-clerk", "sbi-po", "sbi-clerk", "rbi-assistant",
      "upsc-cse-prelims", "cds", "nda", "afcat", "agniveer-army-gd",
      "up-police-constable", "upsssc-pet", "uppsc-prelims",
      "ctet-paper-1", "ctet-paper-2", "uptet-paper-1", "super-tet", "state-police-si", "lic-aao", "lic-ado",
    ];
    for (const slug of required) expect(getExam(slug), slug).toBeDefined();
    expect(EXAMS.length).toBeGreaterThanOrEqual(required.length);
  });

  it("matches well-known official patterns", () => {
    const cgl = getExam("ssc-cgl")!;
    expect(sectionTotals(cgl.sections)).toEqual({ questions: 100, marks: 200 });
    expect(cgl.durationMin).toBe(60);
    expect(cgl.sections.every((s) => s.negative === 0.5)).toBe(true);

    const pet = getExam("upsssc-pet")!;
    expect(sectionTotals(pet.sections)).toEqual({ questions: 100, marks: 100 });

    const upsc = getExam("upsc-cse-prelims")!;
    expect(upsc.durationMin).toBe(240);
    expect(upsc.sections.find((s) => s.id === "csat")!.qualifying).toBe(true);

    const nda = getExam("nda")!;
    expect(sectionTotals(nda.sections).marks).toBe(900);

    const superTet = getExam("super-tet")!;
    expect(sectionTotals(superTet.sections)).toEqual({ questions: 120, marks: 360 });
  });

  it("derives sectional timing for bank prelims", () => {
    const po = getExam("ibps-po")!;
    expect(examPapers(po).map((p) => p.timeMin)).toEqual([20, 20, 20]);
    expect(idealSecondsPerQuestion(po, "english")).toBe(40); // 20 min / 30 q
  });

  it("every exam has bilingual strategy and an https official link", () => {
    for (const e of EXAMS) {
      expect(e.strategyEn.length).toBeGreaterThan(2);
      expect(e.strategyHi.length).toBe(e.strategyEn.length);
      expect(e.officialSite.startsWith("https://")).toBe(true);
    }
  });
});
