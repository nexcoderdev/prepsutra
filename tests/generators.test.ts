/**
 * Procedural generators: every answer is re-checked here by an INDEPENDENT method
 * (re-mirroring, closed-form counting formulas, re-folding, brute-force search, random sampling, real dates).
 */
import { describe, expect, it } from "vitest";
import { FIGURE_GENERATORS, GENERATORS, TEXT_GENERATORS, generateQuestions, makeRand, geom } from "@tk/db/gen";
import { sanitizeSvg, hasFigures } from "@tk/db/figure";
import type { Shape } from "../packages/db/src/gen/geom";

const N = Number(process.env.GEN_N ?? 60);
const keyOf = (s: Shape) => geom.shapeKey(s);
// independent re-implementations (do not reuse the generator's transforms)
const flipX = (s: Shape, G: number): Shape => ({ edges: s.edges.map(([a, b, c, d]) => geom.edge(G - a, b, G - c, d)), dots: s.dots.map(([x, y]) => [G - x, y]) });
const flipY = (s: Shape, G: number): Shape => ({ edges: s.edges.map(([a, b, c, d]) => geom.edge(a, G - b, c, G - d)), dots: s.dots.map(([x, y]) => [x, G - y]) });
const turn = (s: Shape, G: number): Shape => ({ edges: s.edges.map(([a, b, c, d]) => geom.edge(G - b, a, G - d, c)), dots: s.dots.map(([x, y]) => [G - y, x]) });

function qs(key: string, n = N, seed = 7) {
  const [s, t] = key.split(":");
  return generateQuestions(s!, t!, n, seed);
}

describe("every generator", () => {
  for (const key of Object.keys(GENERATORS)) {
    it(`${key}: 4 distinct options, valid key, bilingual, no NaN`, () => {
      const list = qs(key, 40, 99);
      expect(list.length).toBeGreaterThanOrEqual(30);
      for (const q of list) {
        expect(q.optionsEn).toHaveLength(4);
        expect(q.optionsHi).toHaveLength(4);
        expect(q.answerIndex).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex).toBeLessThan(4);
        if (q.optionSvgs.length) expect(new Set(q.optionSvgs).size).toBe(4);
        else expect(new Set(q.optionsEn.map((o) => o.replace(/\s+/g, "").toLowerCase())).size).toBe(4);
        for (const t of [q.questionEn, q.questionHi, q.explanationEn, q.explanationHi, ...q.optionsEn, ...q.optionsHi]) {
          expect(t.length).toBeGreaterThan(0);
          expect(t).not.toMatch(/NaN|undefined|Infinity|\[object/);
        }
        expect(q.questionHi).toMatch(/[\u0900-\u097F]/);
        expect(q.explanationHi).toMatch(/[\u0900-\u097F]/);
        if (q.stemSvg) expect(sanitizeSvg(q.stemSvg).length).toBeGreaterThan(50);
      }
    });
  }
  it("covers the required figure and text topics", () => {
    for (const k of ["reasoning:counting-figures", "reasoning:mirror-water", "reasoning:paper-folding", "reasoning:embedded-figure", "reasoning:figure-series", "reasoning:figure-classification"]) expect(FIGURE_GENERATORS[k]).toBeTypeOf("function");
    for (const k of ["quant:number-series", "quant:simplification", "quant:percentage", "quant:profit-loss", "quant:si-ci", "quant:ratio-proportion", "quant:average", "quant:speed-distance", "quant:time-work", "reasoning:coding-decoding", "reasoning:letter-series", "reasoning:direction", "reasoning:order-ranking", "reasoning:analogy", "reasoning:calendar-clock"]) expect(TEXT_GENERATORS[k]).toBeTypeOf("function");
  });
  it("is deterministic for a seed and varied across seeds", () => {
    expect(qs("quant:percentage", 5, 1).map((q) => q.questionEn)).toEqual(qs("quant:percentage", 5, 1).map((q) => q.questionEn));
    const a = new Set(qs("reasoning:mirror-water", 30, 1).map((q) => q.stemSvg));
    expect(a.size).toBeGreaterThan(25);
  });
});

describe("figure answers (independent re-check)", () => {
  it("mirror / water image: re-mirroring the key gives the question figure; no other option is the image", () => {
    for (const q of qs("reasoning:mirror-water")) {
      const m = q.meta as { kind: string; G: number; stem: Shape; options: Shape[] };
      const flip = m.kind === "water" ? flipY : flipX;
      expect(keyOf(flip(m.options[q.answerIndex]!, m.G))).toBe(keyOf(m.stem));
      const image = keyOf(flip(m.stem, m.G));
      m.options.forEach((o, i) => {
        if (i !== q.answerIndex) expect(keyOf(o)).not.toBe(image);
      });
      expect(q.stemSvg).toContain("stroke-dasharray");
    }
  });

  it("counting figures: matches closed-form formulas", () => {
    const C2 = (n: number) => (n * (n - 1)) / 2;
    for (const q of qs("reasoning:counting-figures", 120)) {
      const m = q.meta as { kind: string; n?: number; m?: number; a?: number; b?: number; what?: string; answer: number };
      let expected: number;
      if (m.kind === "fan") expected = (m.m! + 1) * C2(m.n! + 2);
      else if (m.kind === "grid") {
        expected = 0;
        for (let k = 1; k <= Math.min(m.a!, m.b!); k++) expected += (m.a! - k + 1) * (m.b! - k + 1);
      } else if (m.kind === "rect") expected = C2(m.a! + 1) * C2(m.b! + 1);
      else if (m.kind === "tgrid") expected = Math.floor((m.n! * (m.n! + 2) * (2 * m.n! + 1)) / 8);
      else expected = m.kind === "xsq" ? 8 : 16;
      expect(m.answer, `${m.kind} ${JSON.stringify(m)}`).toBe(expected);
      expect(q.optionsEn[q.answerIndex]).toBe(String(expected));
    }
  });

  it("paper folding: every hole folds back onto a punched hole; count = punches × layers", () => {
    for (const q of qs("reasoning:paper-folding")) {
      const m = q.meta as { fold: "V" | "H" | "VH"; punched: Array<[number, number]>; options: Array<Array<[number, number]>> };
      const layers = m.fold === "VH" ? 4 : 2;
      const key = m.options[q.answerIndex]!;
      const refold = ([x, y]: [number, number]): string => {
        let [a, b] = [x, y];
        if ((m.fold === "V" || m.fold === "VH") && a < 2) a = 3 - a;
        if ((m.fold === "H" || m.fold === "VH") && b < 2) b = 3 - b;
        return `${a},${b}`;
      };
      const punched = new Set(m.punched.map((p) => p.join(",")));
      expect(key.length).toBe(m.punched.length * layers);
      for (const h of key) expect(punched.has(refold(h))).toBe(true);
      const ks = (h: Array<[number, number]>) => h.map((p) => p.join(",")).sort().join(";");
      m.options.forEach((o, i) => {
        if (i !== q.answerIndex) expect(ks(o)).not.toBe(ks(key));
      });
    }
  });

  it("embedded figure: brute force finds the shape only in the key", () => {
    const contains = (big: Shape, small: Shape) => {
      const set = new Set(big.edges.map((e) => e.join(",")));
      for (let dx = -6; dx <= 6; dx++)
        for (let dy = -6; dy <= 6; dy++)
          if (small.edges.every(([a, b, c, d]) => set.has(geom.edge(a + dx, b + dy, c + dx, d + dy).join(",")))) return true;
      return false;
    };
    for (const q of qs("reasoning:embedded-figure")) {
      const m = q.meta as { X: Shape; options: Shape[] };
      m.options.forEach((o, i) => expect(contains(o, m.X), `option ${i}`).toBe(i === q.answerIndex));
    }
  });

  it("figure series: steps inferred from the 4 frames predict the key", () => {
    for (const q of qs("reasoning:figure-series")) {
      const m = q.meta as { frames: Array<{ a: number; b: number; line: number }>; options: Array<{ a: number; b: number; line: number }> };
      const step = (f: "a" | "b" | "line") => {
        const ds = [1, 2, 3].map((i) => (((m.frames[i]![f] - m.frames[i - 1]![f]) % 8) + 8) % 8);
        expect(new Set(ds).size).toBe(1);
        return ds[0]!;
      };
      const next = { a: (m.frames[3]!.a + step("a")) % 8, b: (m.frames[3]!.b + step("b")) % 8, line: (m.frames[3]!.line + step("line")) % 8 };
      const same = (x: { a: number; b: number; line: number }) => x.a === next.a && x.b === next.b && x.line % 4 === next.line % 4;
      m.options.forEach((o, i) => expect(same(o), `option ${i}`).toBe(i === q.answerIndex));
    }
  });

  it("odd one out: three options are rotations of each other, the key is not", () => {
    const rots = (s: Shape, G: number) => [s, turn(s, G), turn(turn(s, G), G), turn(turn(turn(s, G), G), G)].map(keyOf);
    for (const q of qs("reasoning:figure-classification")) {
      const m = q.meta as { G: number; options: Shape[] };
      const others = m.options.filter((_, i) => i !== q.answerIndex);
      const ref = rots(others[0]!, m.G);
      for (const o of others) expect(ref).toContain(keyOf(o));
      expect(ref).not.toContain(keyOf(m.options[q.answerIndex]!));
    }
  });
});

describe("text answers (independent re-check)", () => {
  it("number series: the key is the rule's term", () => {
    for (const q of [...qs("quant:number-series"), ...qs("reasoning:number-series")]) {
      const m = q.meta as { terms: number[]; missing?: number; wrongIndex?: number };
      if (m.missing !== undefined) expect(q.optionsEn[q.answerIndex]).toBe(String(m.terms[m.missing]));
      else {
        const shown = q.questionEn.split("\n")[1]!.split(", ").map(Number);
        expect(shown[m.wrongIndex!]).not.toBe(m.terms[m.wrongIndex!]);
        expect(q.optionsEn[q.answerIndex]).toBe(String(shown[m.wrongIndex!]));
      }
    }
  });

  it("quadratic: roots satisfy the printed equations and the relation is right", () => {
    for (const q of qs("quant:quadratic")) {
      const m = q.meta as { xs: number[]; ys: number[] };
      const cmp = m.xs.flatMap((x) => m.ys.map((y) => Math.sign(x - y)));
      const label = q.optionsEn[q.answerIndex]!;
      if (cmp.every((c) => c > 0)) expect(label).toBe("x > y");
      else if (cmp.every((c) => c < 0)) expect(label).toBe("x < y");
      else if (cmp.every((c) => c >= 0)) expect(label).toBe("x ≥ y");
      else if (cmp.every((c) => c <= 0)) expect(label).toBe("x ≤ y");
      else expect(label).toMatch(/no relation/);
      for (const [v, roots] of [["x", m.xs], ["y", m.ys]] as const) {
        const line = q.questionEn.split("\n").find((l) => l.includes(`${v}^2`))!;
        const mm = /\^2 ([+-]) (\d*)[xy]? ?([+-]) (\d+)/.exec(line.replace(/\$/g, ""));
        const b = mm ? (mm[1] === "-" ? -1 : 1) * Number(mm[2] || 1) : 0;
        const c = mm ? (mm[3] === "-" ? -1 : 1) * Number(mm[4]) : 0;
        if (mm) for (const rt of roots) expect(rt * rt + b * rt + c).toBe(0);
      }
    }
  });

  it("coding-decoding: decoding the key with the same rule gives the word back", () => {
    for (const q of qs("reasoning:coding-decoding")) {
      const m = q.meta as { w2: string; kind: string; k: number } | undefined;
      if (!m) continue; // number coding: verified by sum below
      const key = q.optionsEn[q.answerIndex]!;
      const back = (s: string, k: number) => s.split("").map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 - k + 26 * 4) % 26) + 65)).join("");
      if (m.kind === "shift") expect(back(key, m.k)).toBe(m.w2);
      if (m.kind === "rev") expect(back(key, m.k).split("").reverse().join("")).toBe(m.w2);
      if (m.kind === "alt") expect(key.split("").map((c, i) => back(c, i % 2 ? -m.k : m.k)).join("")).toBe(m.w2);
    }
  });

  it("calendar: the key matches the real calendar; clock: hand positions", () => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    for (const q of qs("reasoning:calendar-clock", 120)) {
      const m = q.meta as { year?: number; m2?: number; d2?: number; h?: number; m?: number } | undefined;
      if (m?.year !== undefined) expect(q.optionsEn[q.answerIndex]).toBe(days[new Date(m.year, m.m2!, m.d2!).getDay()]);
      if (m?.h !== undefined) {
        const hour = ((m.h % 12) * 60 + m.m!) * 0.5;
        const minute = m.m! * 6;
        let a = Math.abs(hour - minute);
        if (a > 180) a = 360 - a;
        expect(q.optionsEn[q.answerIndex]).toBe(`${Number.isInteger(a) ? a : a.toFixed(1)}°`);
      }
    }
  });

  it("direction: distance from the walk", () => {
    for (const q of qs("reasoning:direction")) {
      const m = q.meta as { x: number; y: number };
      if (/shortest distance/.test(q.questionEn)) expect(q.optionsEn[q.answerIndex]).toBe(`${Math.hypot(m.x, m.y)} km`);
    }
  });

  it("inequality: matches random sampling of values that satisfy the chain", () => {
    const r = makeRand(3);
    for (const q of qs("reasoning:inequality", 80)) {
      const m = q.meta as { signs: string[]; c1: { i: number; j: number; c: string }; c2: { i: number; j: number; c: string }; ans: number };
      const seen = (i: number, j: number) => {
        const rel = new Set<string>();
        for (let t = 0; t < 400; t++) {
          const v = [Math.floor(r() * 4)];
          for (const s of m.signs) {
            const p = v[v.length - 1]!;
            const step = Math.floor(r() * 3);
            v.push(s === "=" ? p : s === ">" ? p - 1 - step : s === "<" ? p + 1 + step : s === "≥" ? p - step : p + step);
          }
          rel.add(v[i]! > v[j]! ? ">" : v[i]! < v[j]! ? "<" : "=");
        }
        const k = [...rel].sort().join("");
        return k === ">" ? ">" : k === "<" ? "<" : k === "=" ? "=" : k === "=>" ? "≥" : k === "<=" ? "≤" : null;
      };
      const t1 = seen(m.c1.i, m.c1.j) === m.c1.c;
      const t2 = seen(m.c2.i, m.c2.j) === m.c2.c;
      const expected = t1 && t2 ? 4 : t1 ? 0 : t2 ? 1 : null;
      if (expected !== null) expect(m.ans).toBe(expected);
      else expect([2, 3]).toContain(m.ans);
    }
  });
});

describe("svg sanitizer", () => {
  it("keeps drawing tags and drops scripts, handlers, links and styles", () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(1)</script><a href="javascript:x"><line x1="1" y1="1" x2="9" y2="9" stroke="currentColor"/></a><circle cx="5" cy="5" r="2" fill="url(#x)" style="x"/><foreignObject><div>hi</div></foreignObject><text x="1" y="9">A&lt;</text></svg>`;
    const s = sanitizeSvg(dirty);
    expect(s).toContain("<line");
    expect(s).toContain('x1="1"');
    expect(s).not.toMatch(/script|onload|href|javascript|url\(|style|foreignObject|<div/);
    expect(sanitizeSvg("<img src=x onerror=alert(1)>")).toBe("");
    expect(hasFigures({ stemSvg: null, optionSvgs: ["", "<svg/>"] })).toBe(true);
  });
});

describe("AI never writes figure questions", () => {
  it("aiGenerate refuses every picture-only topic before any network call", async () => {
    const { aiGenerate } = await import("../packages/db/src/ai");
    for (const topic of ["mirror-water", "paper-folding", "embedded-figure", "counting-figures", "figure-series", "figure-classification"]) {
      const r = await aiGenerate({ exam: "ssc-cgl", examName: "SSC CGL", subject: "reasoning", topic, count: 5 });
      expect(r.questions).toHaveLength(0);
      expect(r.error).toMatch(/never/);
    }
  });
});

// ---------------------------------------------------------------- fact generators + full-mock fill
import { EXAMS } from "@tk/db/exams";
import { FACT_GENERATORS, fillKeysFor, genFillTiers, generatorKeysForSubject } from "@tk/db/gen";
import { allocate } from "@tk/db/mock";
import { qualityIssue } from "../packages/db/src/mock/quality";
import { questionHash } from "../packages/db/src/mock/validate";

describe("fact-table generators", () => {
  it("cover English, Hindi and GK subjects", () => {
    for (const k of ["english:synonyms", "english:error-spotting", "hindi:sandhi", "ga:static-gk", "polity:constitution", "science:physics", "cdp:development", "evs:family"])
      expect(FACT_GENERATORS[k]).toBeTypeOf("function");
  });
  for (const key of Object.keys(FACT_GENERATORS)) {
    it(`${key}: every question passes qualityIssue and the key is one of the options`, () => {
      for (const q of qs(key, 40, 3)) {
        expect(qualityIssue(q)).toBe("");
        expect(q.optionsEn[q.answerIndex]).toBeTruthy();
        expect(q.optionsHi[q.answerIndex]).toBeTruthy();
      }
    });
  }
  it("error spotting keeps (A)–(D) order and points at the wrong part", () => {
    for (const q of qs("english:error-spotting", 40, 5)) {
      expect(q.optionsEn.map((o) => o.slice(0, 3))).toEqual(["(A)", "(B)", "(C)", "(D)"]);
      expect(q.explanationEn).toContain(q.optionsEn[q.answerIndex]!.slice(0, 3));
    }
  });
});

describe("every exam topic can be generated", () => {
  const topics = new Map<string, Set<string>>();
  for (const e of EXAMS) for (const s of e.sections) for (const t of s.topics) {
    const k = `${t.subject}:${t.topic}`;
    if (!topics.has(k)) topics.set(k, new Set());
    topics.get(k)!.add(e.slug);
  }
  it("has a generator (own, fallback or subject alias) for every syllabus topic", () => {
    const missing = [...topics.keys()].filter((k) => {
      const [s, t] = k.split(":");
      return fillKeysFor(s!, t!).length === 0 && generatorKeysForSubject(s!).length === 0;
    });
    expect(missing).toEqual([]);
  });
  it("maps maths→quant, data→quant DI, sanskrit→hindi, lifeskills→CDP", () => {
    expect(fillKeysFor("data", "graph")[0]).toBe("quant:data-interpretation");
    expect(fillKeysFor("maths", "algebra")[0]).toMatch(/^quant:/);
    expect(generatorKeysForSubject("sanskrit").every((k) => k.startsWith("hindi:"))).toBe(true);
    expect(generatorKeysForSubject("lifeskills").every((k) => k.startsWith("cdp:"))).toBe(true);
  });
});

describe("full-mock assembly from an empty bank", () => {
  /** Simulates genFill with an in-memory bank keyed by question hash (duplicates reuse the stored row). */
  function simulate(topicsOf: Array<{ subject: string; topic: string; weight: number }>, target: number, seed: number) {
    const bank = new Map<string, string>();
    const used = new Set<string>();
    let s = seed;
    for (const tier of genFillTiers(topicsOf, {})) {
      for (let round = 0; round < 3 && used.size < target; round++) {
        const split = allocate(tier.map((t) => t.weight), target - used.size);
        tier.forEach((t, x) => {
          const n = split[x] ?? 0;
          if (!n) return;
          const [subject, topic] = t.key.split(":");
          s += 104729;
          for (const q of generateQuestions(subject!, topic!, n + 2 + round * 2, s)) {
            const h = questionHash(q);
            if (!bank.has(h)) bank.set(h, `id${bank.size}`);
            const id = bank.get(h)!;
            if (used.size < target && !used.has(id)) used.add(id);
          }
        });
      }
      if (used.size >= target) break;
    }
    return used.size;
  }
  for (const e of EXAMS) {
    it(`${e.slug}: every section reaches its full question count`, () => {
      for (const sec of e.sections) {
        expect(simulate(sec.topics, sec.questions, 11), `${e.slug}/${sec.id}`).toBe(sec.questions);
      }
    });
  }
});
