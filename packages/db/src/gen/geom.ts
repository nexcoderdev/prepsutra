/**
 * Lattice geometry for non-verbal figures: shapes are sets of unit edges on a G×G lattice
 * (horizontal, vertical or 45° diagonal steps) plus filled dots. Every transform is exact, so
 * "is this the mirror image?" is an exact set comparison.
 */
import type { Rand } from "./core";
import { pick, ri } from "./core";

export type Pt = [number, number];
/** a unit edge, endpoints ordered so the key is canonical */
export type Edge = [number, number, number, number];
export interface Shape {
  edges: Edge[];
  dots: Pt[];
}

const ek = (e: Edge) => e.join(",");
export function edge(x1: number, y1: number, x2: number, y2: number): Edge {
  return x1 < x2 || (x1 === x2 && y1 <= y2) ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
}

/** Split a straight lattice segment (h / v / 45°) into unit edges. */
export function unitEdges(x1: number, y1: number, x2: number, y2: number): Edge[] {
  const dx = Math.sign(x2 - x1);
  const dy = Math.sign(y2 - y1);
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  if (n === 0) return [];
  if (dx !== 0 && dy !== 0 && Math.abs(x2 - x1) !== Math.abs(y2 - y1)) throw new Error("segment must be h, v or 45°");
  const out: Edge[] = [];
  for (let i = 0; i < n; i++) out.push(edge(x1 + dx * i, y1 + dy * i, x1 + dx * (i + 1), y1 + dy * (i + 1)));
  return out;
}

export function shapeKey(s: Shape): string {
  const es = [...new Set(s.edges.map(ek))].sort().join(";");
  const ds = [...new Set(s.dots.map((d) => d.join(",")))].sort().join(";");
  return `${es}|${ds}`;
}

export function sameShape(a: Shape, b: Shape): boolean {
  return shapeKey(a) === shapeKey(b);
}

function mapShape(s: Shape, f: (x: number, y: number) => Pt): Shape {
  return {
    edges: s.edges.map(([a, b, c, d]) => {
      const [x1, y1] = f(a, b);
      const [x2, y2] = f(c, d);
      return edge(x1, y1, x2, y2);
    }),
    dots: s.dots.map(([x, y]) => f(x, y)),
  };
}

/** Mirror in a vertical mirror (left ↔ right). */
export const mirrorLR = (s: Shape, G: number) => mapShape(s, (x, y) => [G - x, y]);
/** Water image / mirror below (top ↔ bottom). */
export const mirrorTB = (s: Shape, G: number) => mapShape(s, (x, y) => [x, G - y]);
/** Rotate 90° clockwise about the centre (screen coordinates, y down). */
export const rot90 = (s: Shape, G: number) => mapShape(s, (x, y) => [G - y, x]);
export const rot180 = (s: Shape, G: number) => rot90(rot90(s, G), G);
export const rot270 = (s: Shape, G: number) => rot90(rot180(s, G), G);
export const translate = (s: Shape, dx: number, dy: number) => mapShape(s, (x, y) => [x + dx, y + dy]);

/** All 4 rotations. */
export function rotations(s: Shape, G: number): Shape[] {
  return [s, rot90(s, G), rot180(s, G), rot270(s, G)];
}

/** Random connected path of unit steps (h/v/diagonal) inside [0,G]², never reusing an edge. */
export function randomPath(r: Rand, G: number, steps: number, allowDiag = true): Shape {
  const dirs: Pt[] = allowDiag
    ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
    : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let attempt = 0; attempt < 50; attempt++) {
    let x = ri(r, 0, G);
    let y = ri(r, 0, G);
    const edges: Edge[] = [];
    const used = new Set<string>();
    for (let i = 0; i < steps; i++) {
      const opts = dirs.filter(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        return nx >= 0 && ny >= 0 && nx <= G && ny <= G && !used.has(ek(edge(x, y, nx, ny))) && !crossesDiagonal(used, x, y, nx, ny);
      });
      if (!opts.length) break;
      const [dx, dy] = pick(r, opts);
      const e = edge(x, y, x + dx, y + dy);
      used.add(ek(e));
      edges.push(e);
      x += dx;
      y += dy;
    }
    if (edges.length === steps) return { edges, dots: [] };
  }
  return { edges: unitEdges(0, 0, Math.min(G, steps), 0), dots: [] };
}

/** Two diagonals of the same unit cell would cross at a non-lattice point: avoid that (keeps figures clean). */
function crossesDiagonal(used: Set<string>, x: number, y: number, nx: number, ny: number): boolean {
  if (x === nx || y === ny) return false;
  const other = edge(x, ny, nx, y);
  return used.has(ek(other));
}

/** Random edges anywhere in the lattice (for clutter around an embedded shape). */
export function randomEdges(r: Rand, G: number, n: number): Edge[] {
  const out: Edge[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    const x = ri(r, 0, G);
    const y = ri(r, 0, G);
    const [dx, dy] = pick(r, [[1, 0], [0, 1], [1, 1], [1, -1]] as Pt[]);
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx > G || ny > G) continue;
    const e = edge(x, y, nx, ny);
    if (used.has(ek(e)) || crossesDiagonal(used, x, y, nx, ny)) continue;
    used.add(ek(e));
    out.push(e);
  }
  return out;
}

/** True when `big` contains `small` translated (same size + orientation) somewhere. */
export function containsTranslated(big: Shape, small: Shape, G: number): boolean {
  const bigSet = new Set(big.edges.map(ek));
  const minX = Math.min(...small.edges.flatMap((e) => [e[0], e[2]]));
  const minY = Math.min(...small.edges.flatMap((e) => [e[1], e[3]]));
  const norm = translate(small, -minX, -minY);
  for (let dx = 0; dx <= G; dx++)
    for (let dy = 0; dy <= G; dy++) {
      const t = translate(norm, dx, dy);
      if (t.edges.every((e) => bigSet.has(ek(e)))) return true;
    }
  return false;
}

/** Merge collinear unit edges into maximal segments (for cleaner drawing). */
export function toSegments(edges: Edge[]): Edge[] {
  const set = new Set(edges.map(ek));
  const done = new Set<string>();
  const out: Edge[] = [];
  for (const e of edges) {
    const k = ek(e);
    if (done.has(k)) continue;
    const dx = e[2] - e[0];
    const dy = e[3] - e[1];
    let [sx, sy] = [e[0], e[1]];
    while (set.has(ek(edge(sx - dx, sy - dy, sx, sy)))) {
      sx -= dx;
      sy -= dy;
    }
    let [ex, ey] = [sx, sy];
    while (set.has(ek(edge(ex, ey, ex + dx, ey + dy)))) {
      done.add(ek(edge(ex, ey, ex + dx, ey + dy)));
      ex += dx;
      ey += dy;
    }
    out.push([sx, sy, ex, ey]);
  }
  return out;
}

// ------------------------------------------------------------------ SVG rendering

const NS = 'xmlns="http://www.w3.org/2000/svg"';

/** One shape in a square frame. `box` draws the frame; `cell` is px per lattice unit. */
export function shapeSvg(s: Shape, G: number, opts: { cell?: number; box?: boolean; label?: string; mirror?: "right" | "below" } = {}): string {
  const cell = opts.cell ?? 16;
  const pad = 10;
  const size = G * cell + pad * 2;
  const extraW = opts.mirror === "right" ? 22 : 0;
  const extraH = opts.mirror === "below" ? 22 : 0;
  const parts: string[] = [];
  if (opts.box) parts.push(`<rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="4" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5"/>`);
  for (const [x1, y1, x2, y2] of toSegments(s.edges))
    parts.push(`<line x1="${pad + x1 * cell}" y1="${pad + y1 * cell}" x2="${pad + x2 * cell}" y2="${pad + y2 * cell}"/>`);
  for (const [x, y] of s.dots) parts.push(`<circle cx="${pad + x * cell}" cy="${pad + y * cell}" r="${Math.max(3, cell * 0.22)}" fill="currentColor" stroke="none"/>`);
  if (opts.mirror === "right") {
    parts.push(`<line x1="${size + 10}" y1="4" x2="${size + 10}" y2="${size - 4}" stroke-width="3" stroke-dasharray="5 3"/>`);
    parts.push(`<text x="${size + 10}" y="${size + 12}" font-size="11" text-anchor="middle" fill="currentColor" stroke="none">M</text>`);
  }
  if (opts.mirror === "below") {
    parts.push(`<line x1="4" y1="${size + 10}" x2="${size - 4}" y2="${size + 10}" stroke-width="3" stroke-dasharray="5 3"/>`);
  }
  const w = size + extraW;
  const h = size + extraH + (opts.mirror === "right" ? 14 : 0);
  return `<svg ${NS} viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"${opts.label ? ` aria-label="${opts.label}"` : ""}><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${parts.join("")}</g></svg>`;
}

/** Several framed panels in a row (figure series, folding steps), optional "?" panel and captions. */
export function panelsSvg(panels: Array<{ body: string; caption?: string } | "?">, size: number): string {
  const gap = 8;
  const w = panels.length * size + (panels.length - 1) * gap;
  const capH = panels.some((p) => p !== "?" && p.caption) ? 16 : 0;
  const parts: string[] = [];
  panels.forEach((p, i) => {
    const x = i * (size + gap);
    parts.push(`<rect x="${x + 1}" y="1" width="${size - 2}" height="${size - 2}" rx="4" fill="none" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5"/>`);
    if (p === "?") parts.push(`<text x="${x + size / 2}" y="${size / 2 + 9}" font-size="26" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">?</text>`);
    else {
      parts.push(`<g transform="translate(${x},0)">${p.body}</g>`);
      if (p.caption) parts.push(`<text x="${x + size / 2}" y="${size + 13}" font-size="11" text-anchor="middle" fill="currentColor" stroke="none">${p.caption}</text>`);
    }
  });
  return `<svg ${NS} viewBox="0 0 ${w} ${size + capH}" width="${w}" height="${size + capH}" role="img"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${parts.join("")}</g></svg>`;
}

/** Inner drawing of a shape for use inside a panel of `size` px (no <svg> wrapper). */
export function shapeBody(s: Shape, G: number, size: number): string {
  const pad = 10;
  const cell = (size - pad * 2) / G;
  const parts: string[] = [];
  for (const [x1, y1, x2, y2] of toSegments(s.edges)) parts.push(`<line x1="${r1(pad + x1 * cell)}" y1="${r1(pad + y1 * cell)}" x2="${r1(pad + x2 * cell)}" y2="${r1(pad + y2 * cell)}"/>`);
  for (const [x, y] of s.dots) parts.push(`<circle cx="${r1(pad + x * cell)}" cy="${r1(pad + y * cell)}" r="${r1(Math.max(3, cell * 0.2))}" fill="currentColor" stroke="none"/>`);
  return parts.join("");
}

export const r1 = (n: number) => Math.round(n * 10) / 10;

export function wrapSvg(inner: string, w: number, h: number): string {
  return `<svg ${NS} viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
}
