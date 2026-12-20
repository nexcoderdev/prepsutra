"use client";

import { Fragment, createElement, memo, useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { splitMath, wrapNonLatinInMath } from "@tk/db/math";

const cache = new Map<string, string>();

function renderTex(tex: string, display: boolean): string {
  const key = `${display ? "D" : "I"}${tex}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const html = katex.renderToString(wrapNonLatinInMath(tex), {
    displayMode: display,
    throwOnError: false,
    strict: "ignore",
    trust: false,
    output: "htmlAndMathml",
  });
  if (cache.size > 2000) cache.clear();
  cache.set(key, html);
  return html;
}

/**
 * Text with LaTeX math ($…$, $$…$$, \(…\), \[…\]) rendered by KaTeX. Line breaks are kept (whitespace-pre-line),
 * so syllogism statements, data rows and series show on their own lines. Plain text renders with zero overhead.
 */
export const MathText = memo(function MathText({ text, as = "span", className, lang }: { text: string | null | undefined; as?: "span" | "p" | "div" | "h2" | "h3"; className?: string; lang?: string }) {
  const parts = useMemo(() => splitMath(text), [text]);
  const cls = `whitespace-pre-line ${className ?? ""}`.trim();
  if (!parts.some((p) => p.kind === "math")) return createElement(as, { className: cls, lang }, text ?? "");
  return createElement(
    as,
    { className: `${cls} ps-math-text`, lang },
    parts.map((p, i) =>
      p.kind === "text" ? (
        <Fragment key={i}>{p.value}</Fragment>
      ) : (
        <span key={i} className={p.display ? "ps-math-block" : "ps-math"} dangerouslySetInnerHTML={{ __html: renderTex(p.value, p.display) }} />
      ),
    ),
  );
});
