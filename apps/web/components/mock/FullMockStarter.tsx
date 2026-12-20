"use client";

import { useState } from "react";
import { StartMockButton } from "./StartMockButton";

type D = "MIXED" | "EASY" | "MEDIUM" | "HARD";
const LEVELS: Array<[D, string, string]> = [
  ["MIXED", "मिश्रित", "Mixed"],
  ["EASY", "आसान", "Easy"],
  ["MEDIUM", "मध्यम", "Medium"],
  ["HARD", "कठिन", "Hard"],
];

/** Full-mock start with a difficulty choice (the bank leans to the chosen level and fills the rest). */
export function FullMockStarter({ exam, total }: { exam: string; total: number }) {
  const [d, setD] = useState<D>("MIXED");
  return (
    <div className="w-full sm:w-auto">
      <div className="mb-2 flex items-center gap-1.5" role="radiogroup" aria-label="Difficulty">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">स्तर · Level</span>
        {LEVELS.map(([k, hi, en]) => (
          <button key={k} type="button" role="radio" aria-checked={d === k} onClick={() => setD(k)} className={`chip ${d === k ? "chip-active" : ""}`}>
            {hi}
            <span className="hidden opacity-70 sm:inline"> · {en}</span>
          </button>
        ))}
      </div>
      <StartMockButton exam={exam} difficulty={d} label="नया फुल मॉक शुरू करें" sublabel={`Start new mock · ${total} Q · fresh every time`} className="w-full sm:w-auto" />
    </div>
  );
}
