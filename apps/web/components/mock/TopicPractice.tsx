"use client";

import { useState } from "react";
import { StartMockButton } from "./StartMockButton";

export interface TopicOption {
  key: string; // subject:topic
  en: string;
  hi: string;
  section: string;
}

/** Pick one or more syllabus topics and start a topic-wise mock. */
export function TopicPractice({ exam, topics }: { exam: string; topics: TopicOption[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const [count, setCount] = useState(15);
  const groups = topics.reduce<Record<string, TopicOption[]>>((acc, t) => {
    (acc[t.section] ??= []).push(t);
    return acc;
  }, {});
  const toggle = (k: string) => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : s.length >= 8 ? s : [...s, k]));
  return (
    <div className="glass p-4">
      <div className="space-y-3">
        {Object.entries(groups).map(([section, list]) => (
          <div key={section}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{section}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {list.map((t) => (
                <button key={t.key} type="button" onClick={() => toggle(t.key)} className={`chip ${sel.includes(t.key) ? "chip-active" : "hover:border-neon/40"}`} aria-pressed={sel.includes(t.key)}>
                  {t.hi} <span className="opacity-60">· {t.en}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-300">
          प्रश्न · Questions
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded-lg border border-white/15 bg-ink-900 px-2 py-1.5">
            {[10, 15, 20, 25, 30].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {sel.length ? (
          <StartMockButton exam={exam} type="TOPIC" topics={sel} count={count} label={`टॉपिक मॉक शुरू करें (${sel.length})`} sublabel="Start topic mock" />
        ) : (
          <p className="text-sm text-slate-500">ऊपर से 1–8 टॉपिक चुनें · Pick 1–8 topics</p>
        )}
      </div>
    </div>
  );
}
