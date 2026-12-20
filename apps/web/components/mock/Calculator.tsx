"use client";

import { useState } from "react";

/** Basic on-screen calculator (only offered for exams whose real CBT has one). */
export function Calculator({ onClose }: { onClose: () => void }) {
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState<string>("0");

  const evaluate = (e: string): string => {
    const clean = e.replace(/×/g, "*").replace(/÷/g, "/").replace(/%/g, "/100");
    if (!/^[0-9+\-*/().\s]*$/.test(clean) || !clean.trim()) return "0";
    try {
      // eslint-disable-next-line no-new-func
      const v = Function(`"use strict";return (${clean})`)() as number;
      if (!Number.isFinite(v)) return "Error";
      return String(Math.round(v * 1e10) / 1e10);
    } catch {
      return "Error";
    }
  };
  const press = (k: string) => {
    if (k === "C") return (setExpr(""), setResult("0"));
    if (k === "⌫") return setExpr((x) => x.slice(0, -1));
    if (k === "=") return (setResult(evaluate(expr)), setExpr(evaluate(expr) === "Error" ? "" : evaluate(expr)));
    setExpr((x) => x + k);
  };
  const keys = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "(", ")", "="];
  return (
    <div className="fixed bottom-20 right-3 z-[65] w-64 rounded-2xl border border-[var(--t-border)] bg-[var(--t-solid)] p-3 shadow-2xl" role="dialog" aria-label="Calculator">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-[var(--t-muted)]">Calculator</p>
        <button type="button" onClick={onClose} className="px-1 text-sm" aria-label="Close calculator">
          ✕
        </button>
      </div>
      <div className="mt-2 rounded-lg bg-[var(--t-panel-2)] px-3 py-2 text-right font-mono">
        <p className="min-h-[18px] truncate text-xs text-[var(--t-muted)]">{expr || " "}</p>
        <p className="truncate text-xl font-bold">{result}</p>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            className={`h-10 rounded-lg text-sm font-semibold ${k === "=" ? "col-span-1 bg-[var(--t-accent)] text-[var(--t-accent-ink)]" : "bg-[var(--t-panel-2)]"}`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
