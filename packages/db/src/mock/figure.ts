/**
 * Figure (SVG) support for generated non-verbal questions.
 * Pure + dependency-free so client components can import it ("@tk/db/figure").
 *
 * Figures are produced only by our own generators (never by the AI, never from user input), but every SVG is still
 * passed through `sanitizeSvg` before it reaches the page: only a small allow-list of drawing tags/attributes survives,
 * so a tampered row can never inject script, links, styles or external resources.
 */

const TAGS = new Set(["svg", "g", "path", "line", "polyline", "polygon", "rect", "circle", "ellipse", "text"]);
const ATTRS = new Set([
  "viewBox", "width", "height", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "d", "points",
  "fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "fill-opacity",
  "stroke-opacity", "opacity", "transform", "font-size", "font-weight", "font-family", "text-anchor",
  "dominant-baseline", "xmlns", "role", "aria-label", "preserveAspectRatio",
]);
const SAFE_VALUE = /^[#\w\s.,%()\-+:/ ]*$/u;
const SAFE_TEXT = /^[^<>&]*$/u;

/** Keep only allow-listed SVG tags + attributes (attribute values: plain tokens/numbers/colours only). "" when not an svg. */
export function sanitizeSvg(input: string | null | undefined): string {
  const s = String(input ?? "").trim();
  if (!s.startsWith("<svg") || s.length > 60_000) return "";
  const out: string[] = [];
  const stack: string[] = [];
  const re = /<(\/?)([a-zA-Z]+)([^<>]*?)(\/?)>|([^<>]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m[5] !== undefined) {
      // text node: only inside <text>
      if (stack[stack.length - 1] === "text" && SAFE_TEXT.test(m[5])) out.push(m[5]);
      continue;
    }
    const closing = m[1] === "/";
    const tag = m[2]!;
    if (!TAGS.has(tag)) continue;
    if (closing) {
      const i = stack.lastIndexOf(tag);
      if (i === -1) continue;
      while (stack.length > i) out.push(`</${stack.pop()}>`);
      continue;
    }
    const attrs: string[] = [];
    const ar = /([a-zA-Z][a-zA-Z0-9:-]*)\s*=\s*"([^"]*)"/g;
    let a: RegExpExecArray | null;
    while ((a = ar.exec(m[3] ?? ""))) {
      const name = a[1]!;
      const value = a[2]!;
      if (!ATTRS.has(name)) continue;
      if (!SAFE_VALUE.test(value) || /url\s*\(|javascript|expression/i.test(value)) continue;
      if (name === "xmlns" && value !== "http://www.w3.org/2000/svg") continue;
      attrs.push(`${name}="${value}"`);
    }
    const selfClose = m[4] === "/";
    out.push(`<${tag}${attrs.length ? " " + attrs.join(" ") : ""}${selfClose ? "/" : ""}>`);
    if (!selfClose) stack.push(tag);
  }
  while (stack.length) out.push(`</${stack.pop()}>`);
  const html = out.join("");
  return html.startsWith("<svg") ? html : "";
}

/** True when a question carries generated figures. */
export function hasFigures(q: { stemSvg?: string | null; optionSvgs?: string[] | null }): boolean {
  return Boolean(q.stemSvg) || Boolean(q.optionSvgs && q.optionSvgs.some(Boolean));
}
