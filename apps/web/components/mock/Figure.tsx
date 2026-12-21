"use client";

import { memo, useMemo } from "react";
import { sanitizeSvg } from "@tk/db/figure";

/**
 * A generated figure (non-verbal reasoning, DI table). The SVG comes from our own generators and is re-sanitised
 * here (allow-listed drawing tags only). It draws in `currentColor`, so it follows the dark / light theme and prints black.
 */
export const Figure = memo(function Figure({ svg, label, variant = "stem" }: { svg: string | null | undefined; label?: string; variant?: "stem" | "option" }) {
  const html = useMemo(() => sanitizeSvg(svg), [svg]);
  if (!html) return null;
  return <div className={variant === "stem" ? "ps-fig ps-fig-stem" : "ps-fig ps-fig-opt"} role="img" aria-label={label ?? "figure"} dangerouslySetInnerHTML={{ __html: html }} />;
});
