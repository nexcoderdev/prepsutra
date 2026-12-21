/**
 * Non-verbal reasoning generators with real SVG figures. The answer of every question is derived by the program:
 *   mirror / water image  → exact lattice reflection
 *   counting figures      → exhaustive count over the drawn line arrangement (countTriangles / countSquares)
 *   paper folding         → reflection closure of the punched holes across each fold line
 *   embedded figure       → exact translated sub-set check (and every distractor is proven NOT to contain it)
 *   figure series         → per-element step rules, frame 5 computed
 *   odd one out           → three rotations of one figure + one mirror image (proven not a rotation)
 * AI never writes these topics (see VISUAL_TOPICS); only these generators do.
 */
import type { Diff } from "../mock/assemble";
import { byDiff, mcq, pick, ri, shuffled, type GenQuestion, type Rand } from "./core";
import {
  containsTranslated,
  mirrorLR,
  mirrorTB,
  panelsSvg,
  r1,
  randomEdges,
  randomPath,
  rot180,
  rot270,
  rot90,
  rotations,
  sameShape,
  shapeBody,
  shapeKey,
  shapeSvg,
  translate,
  unitEdges,
  wrapSvg,
  type Edge,
  type Pt,
  type Shape,
} from "./geom";

const LET = "ABCD";

/** 4-option figure MCQ: options are SVGs; option text is just "Figure n" (used as the accessible label). */
function figMcq(
  r: Rand,
  p: {
    topic: string;
    subtopic: string;
    difficulty: Diff;
    questionEn: string;
    questionHi: string;
    stemSvg: string | null;
    correctSvg: string;
    distractorSvgs: string[];
    explain: (ans: string) => { en: string; hi: string };
    conceptEn?: string;
    conceptHi?: string;
    shortcutEn?: string;
    shortcutHi?: string;
    meta?: (order: number[]) => unknown;
    ideal?: number;
  },
): GenQuestion {
  const tokens = ["#0", "#1", "#2", "#3"];
  const q = mcq(r, {
    subject: "reasoning",
    topic: p.topic,
    subtopic: p.subtopic,
    difficulty: p.difficulty,
    questionEn: p.questionEn,
    questionHi: p.questionHi,
    correctEn: tokens[0]!,
    distractorsEn: tokens.slice(1),
    correctSvg: p.correctSvg,
    distractorSvgs: p.distractorSvgs,
    explanationEn: "",
    explanationHi: "",
    stemSvg: p.stemSvg,
    idealTimeSec: p.ideal ?? 45,
  });
  const order = q.optionsEn.map((t) => Number(t.slice(1)));
  const ans = LET[q.answerIndex]!;
  const ex = p.explain(ans);
  return {
    ...q,
    optionsEn: [1, 2, 3, 4].map((n) => `Figure ${n}`),
    optionsHi: [1, 2, 3, 4].map((n) => `आकृति ${n}`),
    explanationEn: ex.en,
    explanationHi: ex.hi,
    conceptEn: p.conceptEn ?? null,
    conceptHi: p.conceptHi ?? null,
    shortcutEn: p.shortcutEn ?? null,
    shortcutHi: p.shortcutHi ?? null,
    meta: p.meta ? p.meta(order) : undefined,
  };
}

/** Distinct shapes only (by exact key), keeping order; drops any equal to `not`. */
function distinctShapes(list: Shape[], not: Shape[]): Shape[] {
  const keys = new Set(not.map(shapeKey));
  const out: Shape[] = [];
  for (const s of list) {
    const k = shapeKey(s);
    if (keys.has(k)) continue;
    keys.add(k);
    out.push(s);
  }
  return out;
}

function asymmetricShape(r: Rand, G: number, steps: number): Shape {
  for (let i = 0; i < 80; i++) {
    const s = randomPath(r, G, steps);
    s.dots = [[ri(r, 0, G), ri(r, 0, G)] as Pt];
    const variants = [s, mirrorLR(s, G), mirrorTB(s, G), rot90(s, G), rot180(s, G), rot270(s, G)];
    if (new Set(variants.map(shapeKey)).size === variants.length) return s;
  }
  throw new Error("no asymmetric shape");
}

// ------------------------------------------------------------------ mirror & water image
export function genMirror(r: Rand, d: Diff): GenQuestion {
  const G = 4;
  const water = r() < 0.35;
  const s = asymmetricShape(r, G, byDiff(d, [4, 5, 7]));
  const correct = water ? mirrorTB(s, G) : mirrorLR(s, G);
  const wrong = distinctShapes(water ? [s, mirrorLR(s, G), rot180(s, G), rot90(s, G)] : [s, mirrorTB(s, G), rot180(s, G), rot90(s, G)], [correct]).slice(0, 3);
  const all = [correct, ...wrong];
  const svg = (x: Shape) => shapeSvg(x, G, { cell: 15, box: true });
  return figMcq(r, {
    topic: "mirror-water",
    subtopic: water ? "Water image" : "Mirror image",
    difficulty: d,
    questionEn: water
      ? "Select the correct water image of the given figure when the water surface is placed below it (dashed line)."
      : "Select the correct mirror image of the given figure when the mirror MN is placed on the right side of the figure (dashed line).",
    questionHi: water
      ? "जल की सतह (बिंदीदार रेखा) को आकृति के नीचे रखने पर दी गई आकृति का सही जल प्रतिबिंब चुनें।"
      : "दर्पण MN (बिंदीदार रेखा) को आकृति के दाईं ओर रखने पर दी गई आकृति का सही दर्पण प्रतिबिंब चुनें।",
    stemSvg: shapeSvg(s, G, { cell: 18, box: true, mirror: water ? "below" : "right" }),
    correctSvg: svg(correct),
    distractorSvgs: wrong.map(svg),
    explain: (a) =>
      water
        ? {
            en: `In a water image (mirror below the figure) top and bottom interchange while left and right stay the same. Flip every line and the dot upside down: that gives option ${a}.\nThe other options are the original figure, its left-right mirror image and a rotated copy, which are not water images.`,
            hi: `जल प्रतिबिंब (नीचे रखा दर्पण) में ऊपर और नीचे की स्थिति आपस में बदल जाती है, जबकि बायाँ-दायाँ वही रहता है। हर रेखा और बिंदु को ऊपर-नीचे पलटें: विकल्प ${a} मिलता है।\nबाकी विकल्प मूल आकृति, बाएँ-दाएँ का दर्पण प्रतिबिंब या घुमाई गई आकृति हैं।`,
          }
        : {
            en: `A mirror on the right (vertical mirror) interchanges left and right; top and bottom stay the same. Flip every line and the dot left-to-right: that gives option ${a}.\nThe other options are the original figure, its water image (top-bottom flip) and a rotated copy.`,
            hi: `दाईं ओर रखा (ऊर्ध्वाधर) दर्पण बाएँ और दाएँ को आपस में बदल देता है; ऊपर-नीचे वही रहता है। हर रेखा और बिंदु को बाएँ-दाएँ पलटें: विकल्प ${a} मिलता है।\nबाकी विकल्प मूल आकृति, उसका जल प्रतिबिंब (ऊपर-नीचे पलटी) या घुमाई गई आकृति हैं।`,
          },
    conceptEn: "Vertical mirror: left ↔ right. Water image (horizontal mirror below): top ↔ bottom.",
    conceptHi: "ऊर्ध्वाधर दर्पण: बायाँ ↔ दायाँ। जल प्रतिबिंब (नीचे क्षैतिज दर्पण): ऊपर ↔ नीचे।",
    shortcutEn: "Track one distinctive part (the dot or a slanting line): its side must swap, everything else stays in line.",
    shortcutHi: "किसी एक खास हिस्से (बिंदु या तिरछी रेखा) पर ध्यान दें: उसकी तरफ़ बदलनी चाहिए, बाकी सीध में रहे।",
    meta: (order) => ({ kind: water ? "water" : "mirror", G, stem: s, options: order.map((i) => all[i]!) }),
    ideal: 40,
  });
}

// ------------------------------------------------------------------ counting figures
type Seg = [number, number, number, number];
interface P2 {
  x: number;
  y: number;
}
const EPS = 1e-7;

function intersect(a: Seg, b: Seg): P2 | null {
  const [x1, y1, x2, y2] = a;
  const [x3, y3, x4, y4] = b;
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(den) < EPS) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
}

function onSeg(p: P2, s: Seg): boolean {
  const [x1, y1, x2, y2] = s;
  const cross = (x2 - x1) * (p.y - y1) - (y2 - y1) * (p.x - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (Math.abs(cross) / len > 1e-6) return false;
  const dot = (p.x - x1) * (x2 - x1) + (p.y - y1) * (y2 - y1);
  return dot >= -EPS && dot <= len * len + EPS;
}

/** All vertices of a line arrangement (endpoints + crossings) and, for each pair, whether a drawn line joins them. */
function arrangement(all: Seg[]) {
  const segs = all.filter((s) => Math.hypot(s[2] - s[0], s[3] - s[1]) > 1e-9);
  const pts: P2[] = [];
  const add = (p: P2) => {
    if (!pts.some((q) => Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6)) pts.push(p);
  };
  for (const s of segs) {
    add({ x: s[0], y: s[1] });
    add({ x: s[2], y: s[3] });
  }
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const p = intersect(segs[i]!, segs[j]!);
    if (p) add(p);
  }
  const lineOf = pts.map((p) => segs.map((s, k) => (onSeg(p, s) ? k : -1)).filter((k) => k >= 0));
  const joined = (i: number, j: number) => lineOf[i]!.some((k) => lineOf[j]!.includes(k));
  return { pts, joined };
}

/** Exhaustive triangle count: 3 vertices, pairwise joined by drawn lines, not collinear. */
export function countTriangles(segs: Seg[]): number {
  const { pts, joined } = arrangement(segs);
  let n = 0;
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      if (!joined(i, j)) continue;
      for (let k = j + 1; k < pts.length; k++) {
        if (!joined(i, k) || !joined(j, k)) continue;
        const a = pts[i]!;
        const b = pts[j]!;
        const c = pts[k]!;
        const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        if (Math.abs(area) > 1e-6) n++;
      }
    }
  return n;
}

/** Exhaustive axis-aligned square (or rectangle) count over the arrangement. */
export function countQuads(segs: Seg[], squaresOnly: boolean): number {
  const { pts, joined } = arrangement(segs);
  const idx = (x: number, y: number) => pts.findIndex((p) => Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6);
  let n = 0;
  for (let i = 0; i < pts.length; i++)
    for (let j = 0; j < pts.length; j++) {
      const a = pts[i]!;
      const c = pts[j]!;
      if (!(c.x > a.x + EPS && c.y > a.y + EPS)) continue;
      if (squaresOnly && Math.abs(c.x - a.x - (c.y - a.y)) > 1e-6) continue;
      const b = idx(c.x, a.y);
      const d = idx(a.x, c.y);
      if (b < 0 || d < 0) continue;
      if (joined(i, b) && joined(b, j) && joined(j, d) && joined(d, i)) n++;
    }
  return n;
}

const C2 = (n: number) => (n * (n - 1)) / 2;
const rr2 = (r: Rand, [lo, hi]: [number, number]) => ri(r, lo, hi);

export function genCounting(r: Rand, d: Diff): GenQuestion {
  const kind = pick(r, byDiff(d, [["fan", "grid", "xsq"], ["fan", "grid", "tgrid", "xsq2"], ["fan", "grid", "tgrid", "xsq2", "rect"]] as const) as readonly string[]);
  const S = 100;
  let segs: Seg[] = [];
  let ans = 0;
  let what: "triangles" | "squares" | "rectangles" = "triangles";
  let en = "";
  let hi = "";
  let meta: Record<string, unknown> = { kind };
  if (kind === "fan") {
    const n = rr2(r, byDiff<[number, number]>(d, [[1, 2], [2, 3], [3, 4]]));
    const m = rr2(r, byDiff<[number, number]>(d, [[0, 1], [1, 1], [1, 2]]));
    const A: [number, number] = [50, 4];
    const B: [number, number] = [4, 96];
    const Cp: [number, number] = [96, 96];
    segs.push([A[0], A[1], B[0], B[1]], [A[0], A[1], Cp[0], Cp[1]], [B[0], B[1], Cp[0], Cp[1]]);
    for (let i = 1; i <= n; i++) {
      const x = B[0] + ((Cp[0] - B[0]) * i) / (n + 1);
      segs.push([A[0], A[1], r1(x), 96]);
    }
    for (let j = 1; j <= m; j++) {
      const y = A[1] + ((96 - A[1]) * j) / (m + 1);
      const t = (y - A[1]) / (96 - A[1]);
      segs.push([A[0] + (B[0] - A[0]) * t, y, A[0] + (Cp[0] - A[0]) * t, y]);
    }
    ans = countTriangles(segs);
    meta = { kind, n, m };
    en = `Count by the lines from the top vertex: there are ${n + 2} lines from the apex, and every pair of them makes a triangle with each horizontal base line.\nPairs of apex lines = C(${n + 2}, 2) = ${C2(n + 2)}; horizontal bases = ${m + 1}.\nTotal = ${C2(n + 2)} × ${m + 1} = ${ans} triangles.`;
    hi = `ऊपरी शीर्ष से निकलने वाली रेखाओं से गिनें: शीर्ष से ${n + 2} रेखाएँ हैं, और इनमें से हर जोड़ी हर क्षैतिज आधार रेखा के साथ एक त्रिभुज बनाती है।\nजोड़ियाँ = C(${n + 2}, 2) = ${C2(n + 2)}; क्षैतिज आधार = ${m + 1}।\nकुल = ${C2(n + 2)} × ${m + 1} = ${ans} त्रिभुज।`;
  } else if (kind === "grid" || kind === "rect") {
    const a = rr2(r, byDiff<[number, number]>(d, [[2, 3], [2, 3], [3, 4]]));
    const b = kind === "rect" ? ri(r, 2, 3) : ri(r, a === 2 ? 2 : a - 1, a);
    what = kind === "rect" ? "rectangles" : "squares";
    const cell = Math.floor(92 / Math.max(a, b));
    const x0 = (S - b * cell) / 2;
    const y0 = (S - a * cell) / 2;
    for (let i = 0; i <= a; i++) segs.push([x0, y0 + i * cell, x0 + b * cell, y0 + i * cell]);
    for (let j = 0; j <= b; j++) segs.push([x0 + j * cell, y0, x0 + j * cell, y0 + a * cell]);
    ans = countQuads(segs, what === "squares");
    meta = { kind, a, b, what };
    if (what === "squares") {
      const terms: string[] = [];
      for (let k = 1; k <= Math.min(a, b); k++) terms.push(`${a - k + 1}×${b - k + 1}`);
      en = `The figure is a ${a} × ${b} grid of equal squares. Squares of side k number (${a}−k+1)(${b}−k+1).\nTotal = ${terms.join(" + ")} = ${ans} squares.`;
      hi = `आकृति ${a} × ${b} बराबर वर्गों का जाल है। भुजा k वाले वर्गों की संख्या (${a}−k+1)(${b}−k+1) होती है।\nकुल = ${terms.join(" + ")} = ${ans} वर्ग।`;
    } else {
      en = `Every rectangle is fixed by choosing 2 of the ${a + 1} horizontal lines and 2 of the ${b + 1} vertical lines.\nTotal = C(${a + 1}, 2) × C(${b + 1}, 2) = ${C2(a + 1)} × ${C2(b + 1)} = ${ans} rectangles (squares included).`;
      hi = `हर आयत ${a + 1} क्षैतिज रेखाओं में से 2 और ${b + 1} ऊर्ध्वाधर रेखाओं में से 2 चुनने से बनता है।\nकुल = C(${a + 1}, 2) × C(${b + 1}, 2) = ${C2(a + 1)} × ${C2(b + 1)} = ${ans} आयत (वर्ग सहित)।`;
    }
  } else if (kind === "tgrid") {
    const n = rr2(r, byDiff<[number, number]>(d, [[2, 2], [2, 3], [3, 4]]));
    const A: [number, number] = [50, 6];
    const h = 88;
    const w = 92;
    const P = (row: number, k: number): [number, number] => [A[0] - (w / 2) * (row / n) + (w / n) * k, A[1] + (h * row) / n];
    for (let i = 1; i <= n; i++) {
      const [lx, ly] = P(i, 0);
      const [rx, ry] = P(i, i);
      segs.push([lx, ly, rx, ry]);
    }
    for (let k = 0; k < n; k++) {
      // lines parallel to the left side and to the right side
      const [x1, y1] = P(k, k);
      const [x2, y2] = P(n, k);
      segs.push([x1, y1, x2, y2]);
      const [x3, y3] = P(k, 0);
      const [x4, y4] = P(n, n - k);
      segs.push([x3, y3, x4, y4]);
    }
    ans = countTriangles(segs);
    meta = { kind, n };
    en = `The big triangle is divided into ${n * n} small equal triangles (${n} rows). Count by size: upright triangles of side k number (${n}−k+1)(${n}−k+2)/2 and inverted ones also exist for side k ≤ ${Math.floor(n / 2)}.\nAdding all sizes gives ${ans} triangles (formula ⌊n(n+2)(2n+1)/8⌋ with n = ${n}).`;
    hi = `बड़ा त्रिभुज ${n * n} छोटे बराबर त्रिभुजों (${n} पंक्तियाँ) में बँटा है। आकार के अनुसार गिनें: भुजा k वाले सीधे त्रिभुज (${n}−k+1)(${n}−k+2)/2 हैं और k ≤ ${Math.floor(n / 2)} के लिए उल्टे त्रिभुज भी बनते हैं।\nसब जोड़ने पर ${ans} त्रिभुज (सूत्र ⌊n(n+2)(2n+1)/8⌋, n = ${n})।`;
  } else {
    // square with both diagonals (xsq) or diagonals + both mid-lines (xsq2)
    const m = 6;
    const M = 94;
    segs = [[m, m, M, m], [M, m, M, M], [M, M, m, M], [m, M, m, m], [m, m, M, M], [M, m, m, M]];
    if (kind === "xsq2") segs.push([50, m, 50, M], [m, 50, M, 50]);
    ans = countTriangles(segs);
    meta = { kind };
    en =
      kind === "xsq"
        ? `The two diagonals cut the square into 4 small triangles. Each half of the square cut by one diagonal is also a triangle: 2 + 2 = 4 more.\nTotal = 4 + 4 = ${ans} triangles.`
        : `Diagonals + both middle lines make 8 smallest triangles. Two neighbouring small triangles on each side join into a medium triangle with its apex at the centre: 4 more. Each diagonal also splits the square into 2 big triangles: 4 more.\nTotal = 8 + 4 + 4 = ${ans} triangles.`;
    hi =
      kind === "xsq"
        ? `दोनों विकर्ण वर्ग को 4 छोटे त्रिभुजों में बाँटते हैं। एक विकर्ण से बने वर्ग के दोनों आधे भाग भी त्रिभुज हैं: 2 + 2 = 4 और।\nकुल = 4 + 4 = ${ans} त्रिभुज।`
        : `विकर्ण + दोनों मध्य रेखाएँ 8 सबसे छोटे त्रिभुज बनाती हैं। हर भुजा पर दो पास वाले छोटे त्रिभुज मिलकर केंद्र-शीर्ष वाला मध्यम त्रिभुज बनाते हैं: 4 और। हर विकर्ण वर्ग को 2 बड़े त्रिभुजों में बाँटता है: 4 और।\nकुल = 8 + 4 + 4 = ${ans} त्रिभुज।`;
  }
  const lines = segs.map(([x1, y1, x2, y2]) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}"/>`).join("");
  const stem = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108" width="180" height="180" role="img" aria-label="figure"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${lines}</g></svg>`;
  const near = [ans - 1, ans + 1, ans + 2, ans - 2, ans + 3, ans + 4].filter((x) => x > 0);
  const wrong = shuffled(r, near).slice(0, 5).map(String);
  const nameEn = what;
  const nameHi = what === "triangles" ? "त्रिभुज" : what === "squares" ? "वर्ग" : "आयत";
  return mcq(r, {
    subject: "reasoning",
    topic: "counting-figures",
    subtopic: `Counting ${what}`,
    difficulty: d,
    questionEn: `How many ${nameEn} are there in the given figure?`,
    questionHi: `दी गई आकृति में कितने ${nameHi} हैं?`,
    correctEn: String(ans),
    distractorsEn: wrong,
    explanationEn: en,
    explanationHi: hi,
    conceptEn: "Count systematically — by size or by the lines that form each shape — instead of by eye.",
    conceptHi: "आँख से नहीं, व्यवस्थित ढंग से गिनें — आकार के अनुसार या आकृति बनाने वाली रेखाओं के अनुसार।",
    stemSvg: stem,
    idealTimeSec: byDiff(d, [40, 55, 70]),
    meta: { ...meta, segs, answer: ans },
  });
}

// ------------------------------------------------------------------ paper folding & cutting
type Cell = [number, number];
type Fold = "V" | "H" | "VH";
const ck = (c: Cell) => c.join(",");

/** Unfold: reflect every hole across each fold line (columns 0..3 ↔ 3..0, rows likewise). */
export function unfoldHoles(fold: Fold, punched: Cell[]): Cell[] {
  let set = punched.map((c) => [c[0], c[1]] as Cell);
  if (fold === "H" || fold === "VH") set = [...set, ...set.map(([c, rr]) => [c, 3 - rr] as Cell)];
  if (fold === "V" || fold === "VH") set = [...set, ...set.map(([c, rr]) => [3 - c, rr] as Cell)];
  const seen = new Set<string>();
  return set.filter((c) => (seen.has(ck(c)) ? false : (seen.add(ck(c)), true))).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
const holeKey = (h: Cell[]) => h.map(ck).sort().join(";");

function paperSvg(holes: Cell[], size = 76): string {
  const pad = 6;
  const c = (size - pad * 2) / 4;
  const parts = [`<rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}" fill="none"/>`];
  for (const [x, y] of holes) parts.push(`<circle cx="${r1(pad + c * (x + 0.5))}" cy="${r1(pad + c * (y + 0.5))}" r="${r1(c * 0.28)}" fill="currentColor" stroke="none"/>`);
  return wrapSvg(parts.join(""), size, size);
}

export function genPaperFolding(r: Rand, d: Diff): GenQuestion {
  const fold: Fold = d === "EASY" ? pick(r, ["V", "H"] as const) : d === "HARD" ? "VH" : pick(r, ["V", "H", "VH"] as const);
  const cols = fold === "H" ? [0, 1, 2, 3] : [2, 3];
  const rows = fold === "V" ? [0, 1, 2, 3] : [2, 3];
  const nPunch = byDiff(d, [1, ri(r, 1, 2), 2]);
  const punched: Cell[] = [];
  while (punched.length < nPunch) {
    const c: Cell = [pick(r, cols), pick(r, rows)];
    if (!punched.some((p) => ck(p) === ck(c))) punched.push(c);
  }
  const correct = unfoldHoles(fold, punched);
  const cands: Cell[][] = [
    punched,
    unfoldHoles(fold === "V" ? "H" : fold === "H" ? "V" : "V", punched),
    unfoldHoles(fold === "VH" ? "H" : fold, punched).map(([x, y]) => [x, (y + 1) % 4] as Cell),
    correct.slice(0, -1),
    correct.map(([x, y]) => [3 - y, 3 - x] as Cell),
    unfoldHoles(fold, punched.map(([x, y]) => [x, y === 3 ? 2 : 3] as Cell)),
    unfoldHoles("VH", punched),
  ];
  const keys = new Set([holeKey(correct)]);
  const wrong: Cell[][] = [];
  for (const c of cands) {
    if (!c.length || wrong.length >= 3) continue;
    const k = holeKey(c);
    if (keys.has(k)) continue;
    keys.add(k);
    wrong.push(c);
  }
  // stem: fold steps + punched folded paper
  const size = 76;
  const pad = 6;
  const cw = (size - pad * 2) / 4;
  const full = `<rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}"/>`;
  const vLine = `<line x1="${size / 2}" y1="${pad - 3}" x2="${size / 2}" y2="${size - pad + 3}" stroke-dasharray="4 3" stroke-width="1.6"/>`;
  const hLine = `<line x1="${pad - 3}" y1="${size / 2}" x2="${size - pad + 3}" y2="${size / 2}" stroke-dasharray="4 3" stroke-width="1.6"/>`;
  const arrowLR = `<path d="M ${pad + cw} ${size / 2 - 6} Q ${size / 2} ${pad + 2} ${size - pad - cw} ${size / 2 - 6}" stroke-width="1.6"/><path d="M ${size - pad - cw - 6} ${size / 2 - 10} L ${size - pad - cw} ${size / 2 - 6} L ${size - pad - cw - 7} ${size / 2 - 3}" stroke-width="1.6"/>`;
  const arrowTB = (x0: number) => `<path d="M ${x0 + 6} ${pad + cw} Q ${x0 + 18} ${size / 2} ${x0 + 6} ${size - pad - cw}" stroke-width="1.6"/><path d="M ${x0 + 2} ${size - pad - cw - 6} L ${x0 + 6} ${size - pad - cw} L ${x0 + 10} ${size - pad - cw - 6}" stroke-width="1.6"/>`;
  const holesIn = (h: Cell[]) => h.map(([x, y]) => `<circle cx="${r1(pad + cw * (x + 0.5))}" cy="${r1(pad + cw * (y + 0.5))}" r="${r1(cw * 0.28)}" fill="currentColor" stroke="none"/>`).join("");
  const panels: Array<{ body: string; caption: string }> = [];
  if (fold === "V") {
    panels.push({ body: full + vLine + arrowLR, caption: "1" });
    panels.push({ body: `<rect x="${size / 2}" y="${pad}" width="${size / 2 - pad}" height="${size - pad * 2}"/>` + holesIn(punched), caption: "2" });
  } else if (fold === "H") {
    panels.push({ body: full + hLine + arrowTB(pad + cw), caption: "1" });
    panels.push({ body: `<rect x="${pad}" y="${size / 2}" width="${size - pad * 2}" height="${size / 2 - pad}"/>` + holesIn(punched), caption: "2" });
  } else {
    panels.push({ body: full + vLine + arrowLR, caption: "1" });
    panels.push({ body: `<rect x="${size / 2}" y="${pad}" width="${size / 2 - pad}" height="${size - pad * 2}"/>` + hLine.replace(`x1="${pad - 3}"`, `x1="${size / 2 - 3}"`) + arrowTB(size / 2 + 2), caption: "2" });
    panels.push({ body: `<rect x="${size / 2}" y="${size / 2}" width="${size / 2 - pad}" height="${size / 2 - pad}"/>` + holesIn(punched), caption: "3" });
  }
  const all = [correct, ...wrong];
  const foldEn = fold === "V" ? "folded once along the vertical dashed line (left half onto the right half)" : fold === "H" ? "folded once along the horizontal dashed line (top half onto the bottom half)" : "folded twice — first left half onto the right, then top half onto the bottom —";
  const foldHi = fold === "V" ? "ऊर्ध्वाधर बिंदीदार रेखा पर एक बार मोड़ा गया (बायाँ आधा दाएँ पर)" : fold === "H" ? "क्षैतिज बिंदीदार रेखा पर एक बार मोड़ा गया (ऊपर का आधा नीचे पर)" : "दो बार मोड़ा गया — पहले बायाँ आधा दाएँ पर, फिर ऊपर का आधा नीचे पर —";
  const layers = fold === "VH" ? 4 : 2;
  return figMcq(r, {
    topic: "paper-folding",
    subtopic: fold === "VH" ? "Two folds + punch" : "One fold + punch",
    difficulty: d,
    questionEn: `A square sheet of paper is ${foldEn} and then punched as shown in the last step. How will the paper look when it is unfolded?`,
    questionHi: `एक वर्गाकार कागज़ ${foldHi} और फिर अंतिम चरण में दिखाए अनुसार छेद किया गया। खोलने पर कागज़ कैसा दिखेगा?`,
    stemSvg: panelsSvg(panels, size),
    correctSvg: paperSvg(correct),
    distractorSvgs: wrong.map((h) => paperSvg(h)),
    explain: (a) => ({
      en: `The punch goes through ${layers} layers, so each punched hole appears ${layers} times: ${punched.length} × ${layers} = ${correct.length} holes.\nUnfold step by step: each hole is reflected across the fold line it was folded on${fold === "VH" ? " (first the horizontal fold, then the vertical one)" : ""}. The holes sit symmetrically about the fold line(s) — option ${a}.`,
      hi: `छेद ${layers} परतों से होकर जाता है, इसलिए हर छेद ${layers} बार दिखेगा: ${punched.length} × ${layers} = ${correct.length} छेद।\nक्रम से खोलें: हर छेद उस मोड़ रेखा के दूसरी ओर प्रतिबिंबित होता है${fold === "VH" ? " (पहले क्षैतिज मोड़, फिर ऊर्ध्वाधर)" : ""}। छेद मोड़ रेखा(ओं) के दोनों ओर सममित होते हैं — विकल्प ${a}।`,
    }),
    conceptEn: "Number of holes = holes punched × layers (2 per fold). Each unfold reflects the holes across that fold line.",
    conceptHi: "छेदों की संख्या = किए गए छेद × परतें (हर मोड़ पर 2 गुना)। हर बार खोलने पर छेद मोड़ रेखा के पार प्रतिबिंबित होते हैं।",
    shortcutEn: "First count the holes (punches × layers) — it often removes two options at once.",
    shortcutHi: "पहले छेद गिनें (छेद × परतें) — अक्सर इससे दो विकल्प तुरंत हट जाते हैं।",
    meta: (order) => ({ kind: "paper", fold, punched, options: order.map((i) => all[i]!) }),
    ideal: byDiff(d, [35, 45, 55]),
  });
}

// ------------------------------------------------------------------ embedded figure
export function genEmbedded(r: Rand, d: Diff): GenQuestion {
  const G = 4;
  for (let attempt = 0; attempt < 60; attempt++) {
    const X = randomPath(r, 2, byDiff(d, [3, 3, 4]));
    const variants = distinctShapes([mirrorLR(X, 2), mirrorTB(X, 2), rot90(X, 2), rot180(X, 2), rot270(X, 2)], [X]).filter((v) => !containsTranslated(v, X, 2));
    if (variants.length < 3) continue;
    const place = (s: Shape): Shape => {
      const xs = s.edges.flatMap((e) => [e[0], e[2]]);
      const ys = s.edges.flatMap((e) => [e[1], e[3]]);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const w = Math.max(...xs) - minX;
      const h = Math.max(...ys) - minY;
      return translate(s, ri(r, 0, G - w) - minX, ri(r, 0, G - h) - minY);
    };
    const clutter = byDiff(d, [4, 6, 8]);
    const build = (s: Shape): Shape => {
      const base = place(s);
      return { edges: [...base.edges, ...randomEdges(r, G, clutter)], dots: [] };
    };
    const correct = build(X);
    const wrong = shuffled(r, variants).slice(0, 3).map(build);
    if (!containsTranslated(correct, X, G)) continue;
    if (wrong.some((w) => containsTranslated(w, X, G))) continue;
    const keys = new Set([correct, ...wrong].map(shapeKey));
    if (keys.size !== 4) continue;
    const all = [correct, ...wrong];
    const svg = (s: Shape) => shapeSvg(s, G, { cell: 15, box: true });
    return figMcq(r, {
      topic: "embedded-figure",
      subtopic: "Find the hidden figure",
      difficulty: d,
      questionEn: "In which option figure is the given figure embedded (as it is — same size and direction, rotation not allowed)?",
      questionHi: "किस विकल्प आकृति में दी गई आकृति निहित (छिपी) है (उसी आकार और दिशा में — घुमाना मना है)?",
      stemSvg: shapeSvg(X, 2, { cell: 15, box: true }),
      correctSvg: svg(correct),
      distractorSvgs: wrong.map(svg),
      explain: (a) => ({
        en: `Look for the exact pattern of lines in the same orientation. Option ${a} contains the given figure line for line.\nThe other options contain only a rotated or mirrored version of it, which does not count.`,
        hi: `उसी दिशा में रेखाओं का ठीक वही पैटर्न खोजें। विकल्प ${a} में दी गई आकृति रेखा-दर-रेखा मौजूद है।\nबाकी विकल्पों में उसका केवल घुमाया या पलटा हुआ रूप है, जो मान्य नहीं है।`,
      }),
      conceptEn: "Embedded figure: the figure must appear with the same size, shape and orientation.",
      conceptHi: "निहित आकृति: आकृति उसी आकार, रूप और दिशा में दिखनी चाहिए।",
      shortcutEn: "Start from the most unusual line (a slant or a corner) of the given figure and check only places where it appears.",
      shortcutHi: "दी गई आकृति की सबसे अलग रेखा (तिरछी रेखा या कोना) से शुरू करें और केवल वहीं जाँचें जहाँ वह दिखे।",
      meta: (order) => ({ kind: "embedded", G, X, options: order.map((i) => all[i]!) }),
      ideal: byDiff(d, [40, 50, 60]),
    });
  }
  throw new Error("embedded: could not build");
}

// ------------------------------------------------------------------ figure series
const RING: Pt[] = [[0, 0], [2, 0], [4, 0], [4, 2], [4, 4], [2, 4], [0, 4], [0, 2]];
interface Frame {
  a: number;
  b: number;
  line: number;
}
const frameKey = (f: Frame) => `${f.a}|${f.b}|${f.line}`;

function frameBody(f: Frame, size: number, withLine: boolean): string {
  const pad = 12;
  const c = (size - pad * 2) / 4;
  const P = (p: Pt) => [pad + p[0] * c, pad + p[1] * c];
  const [ax, ay] = P(RING[f.a]!);
  const [bx, by] = P(RING[f.b]!);
  const parts = [`<circle cx="${r1(ax!)}" cy="${r1(ay!)}" r="5.5" fill="currentColor" stroke="none"/>`, `<rect x="${r1(bx! - 5)}" y="${r1(by! - 5)}" width="10" height="10" fill="none" stroke-width="2"/>`];
  if (withLine) {
    const ang = (f.line * Math.PI) / 4;
    const L = c * 1.3;
    const cx = size / 2;
    const cy = size / 2;
    parts.push(`<line x1="${r1(cx - L * Math.sin(ang))}" y1="${r1(cy - L * Math.cos(ang))}" x2="${r1(cx + L * Math.sin(ang))}" y2="${r1(cy + L * Math.cos(ang))}"/>`);
    parts.push(`<circle cx="${r1(cx + L * Math.sin(ang))}" cy="${r1(cy + L * Math.cos(ang))}" r="2.5" fill="currentColor" stroke="none"/>`);
  }
  return parts.join("");
}

/** frame i of a series */
export function seriesFrame(start: Frame, step: Frame, i: number): Frame {
  return { a: (((start.a + step.a * i) % 8) + 8) % 8, b: (((start.b + step.b * i) % 8) + 8) % 8, line: (((start.line + step.line * i) % 8) + 8) % 8 };
}

export function genFigureSeries(r: Rand, d: Diff): GenQuestion {
  const withLine = d !== "EASY";
  for (let attempt = 0; attempt < 50; attempt++) {
    const start: Frame = { a: ri(r, 0, 7), b: ri(r, 0, 7), line: ri(r, 0, 7) };
    const step: Frame = { a: pick(r, [1, 2, 3]), b: -pick(r, [1, 2]), line: withLine ? pick(r, [1, 2, 3]) : 0 };
    const frames = [0, 1, 2, 3, 4].map((i) => seriesFrame(start, step, i));
    if (frames.some((f) => f.a === f.b)) continue;
    const ans = frames[4]!;
    const cands: Frame[] = [
      { ...ans, a: (ans.a + 1) % 8 },
      { ...ans, b: (ans.b + 1) % 8 },
      frames[3]!,
      { ...ans, line: (ans.line + 2) % 8 },
      { ...ans, a: (ans.a + 7) % 8 },
      { a: ans.b, b: ans.a, line: ans.line },
    ].filter((f) => f.a !== f.b);
    const keys = new Set([frameKey(ans)]);
    const wrong: Frame[] = [];
    for (const c of cands) {
      if (wrong.length >= 3 || keys.has(frameKey(c))) continue;
      if (!withLine && c.line !== ans.line) continue;
      keys.add(frameKey(c));
      wrong.push(c);
    }
    if (wrong.length < 3) continue;
    const size = 64;
    const one = (f: Frame) => wrapSvg(`<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="4" stroke-opacity="0.45" stroke-width="1.5"/>` + frameBody(f, size, withLine), size, size);
    const all = [ans, ...wrong];
    const dirA = `${step.a} step${step.a > 1 ? "s" : ""} clockwise`;
    const dirB = `${-step.b} step${-step.b > 1 ? "s" : ""} anticlockwise`;
    return figMcq(r, {
      topic: "figure-series",
      subtopic: "Figure series",
      difficulty: d,
      questionEn: "Select the figure that will come next in the given series.",
      questionHi: "दी गई श्रृंखला में आगे आने वाली आकृति चुनें।",
      stemSvg: panelsSvg([...frames.slice(0, 4).map((f) => ({ body: frameBody(f, size, withLine) })), "?"], size),
      correctSvg: one(ans),
      distractorSvgs: wrong.map(one),
      explain: (a) => ({
        en: `Positions are the 8 points around the box (corners and mid-points of the sides).\n• The black dot moves ${dirA} each time.\n• The small square moves ${dirB} each time.${withLine ? `\n• The centre line turns ${step.line * 45}° clockwise each time.` : ""}\nApplying the same moves to figure 4 gives option ${a}.`,
        hi: `खाने के चारों ओर 8 स्थान हैं (कोने और भुजाओं के मध्य बिंदु)।\n• काला बिंदु हर बार ${step.a} स्थान घड़ी की दिशा में चलता है।\n• छोटा वर्ग हर बार ${-step.b} स्थान घड़ी की उल्टी दिशा में चलता है।${withLine ? `\n• बीच की रेखा हर बार ${step.line * 45}° घड़ी की दिशा में घूमती है।` : ""}\nचौथी आकृति पर यही नियम लगाने से विकल्प ${a} मिलता है।`,
      }),
      conceptEn: "Track each element separately: its position and how many steps it moves (and in which direction) between frames.",
      conceptHi: "हर तत्व को अलग से देखें: उसका स्थान और वह हर बार कितने कदम व किस दिशा में चलता है।",
      meta: (order) => ({ kind: "series", start, step, frames: frames.slice(0, 4), options: order.map((i) => all[i]!) }),
      ideal: byDiff(d, [35, 45, 55]),
    });
  }
  throw new Error("series: could not build");
}

// ------------------------------------------------------------------ odd one out (figures)
export function genFigureOdd(r: Rand, d: Diff): GenQuestion {
  const G = 4;
  for (let attempt = 0; attempt < 60; attempt++) {
    const s = asymmetricShape(r, G, byDiff(d, [4, 5, 6]));
    const rots = rotations(s, G);
    const m = mirrorLR(s, G);
    if (rots.some((x) => sameShape(x, m))) continue;
    const same = shuffled(r, [0, 1, 2, 3]).slice(0, 3).map((i) => rots[i]!);
    const odd = rotations(m, G)[ri(r, 0, 3)]!;
    const svg = (x: Shape) => shapeSvg(x, G, { cell: 15, box: true });
    const all = [odd, ...same];
    return figMcq(r, {
      topic: "figure-classification",
      subtopic: "Odd one out (rotation vs mirror)",
      difficulty: d,
      questionEn: "Three of the following four figures are alike in a certain way and one is different. Select the odd one out.",
      questionHi: "निम्नलिखित चार आकृतियों में से तीन किसी प्रकार एक समान हैं और एक भिन्न है। भिन्न आकृति चुनें।",
      stemSvg: null,
      correctSvg: svg(odd),
      distractorSvgs: same.map(svg),
      explain: (a) => ({
        en: `Three figures are the same figure turned through 90°/180°/270° (rotate them and they match exactly). Option ${a} is its mirror image — no rotation can produce it, so it is the odd one.`,
        hi: `तीन आकृतियाँ एक ही आकृति हैं जिन्हें 90°/180°/270° घुमाया गया है (घुमाने पर ठीक मेल खाती हैं)। विकल्प ${a} उसका दर्पण प्रतिबिंब है — किसी भी घुमाव से नहीं बन सकता, इसलिए वही भिन्न है।`,
      }),
      conceptEn: "Rotation keeps the order of parts (clockwise stays clockwise); a mirror image reverses it.",
      conceptHi: "घुमाने पर हिस्सों का क्रम (घड़ी की दिशा) वही रहता है; दर्पण प्रतिबिंब में क्रम उल्टा हो जाता है।",
      shortcutEn: "Pick the dot and the nearest slanting line: go round clockwise from the dot in each figure — the one where the order flips is the odd one.",
      shortcutHi: "बिंदु और पास की तिरछी रेखा देखें: हर आकृति में बिंदु से घड़ी की दिशा में चलें — जिसमें क्रम उल्टा हो वही भिन्न है।",
      meta: (order) => ({ kind: "odd", G, base: s, options: order.map((i) => all[i]!) }),
      ideal: byDiff(d, [35, 45, 55]),
    });
  }
  throw new Error("odd: could not build");
}

export type { Edge };
export { unitEdges, shapeBody };
