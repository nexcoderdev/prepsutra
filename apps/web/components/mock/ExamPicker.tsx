"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export interface PickerExam {
  slug: string;
  name: string;
  nameHi: string;
  short: string;
  category: string;
  totalQuestions: number;
  totalMarks: number;
  durationMin: number;
  hasNegative: boolean;
  popular: boolean;
  keywords: string[];
}

export function ExamPicker({ exams, categories }: { exams: PickerExam[]; categories: Array<{ key: string; en: string; hi: string }> }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("");
  const list = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return exams.filter((e) => {
      if (cat === "popular" ? !e.popular : cat && e.category !== cat) return false;
      if (!terms.length) return true;
      const hay = `${e.name} ${e.nameHi} ${e.short} ${e.slug} ${e.keywords.join(" ")}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [exams, q, cat]);

  return (
    <div>
      <label htmlFor="exam-q" className="sr-only">
        Search exams
      </label>
      <input
        id="exam-q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="परीक्षा खोजें… e.g. CGL, NTPC, UP Police, CTET"
        className="input"
        autoComplete="off"
      />
      <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Exam categories">
        {[{ key: "", en: "All", hi: "सभी" }, { key: "popular", en: "Popular", hi: "लोकप्रिय" }, ...categories].map((c) => (
          <button
            key={c.key || "all"}
            type="button"
            onClick={() => setCat(c.key)}
            className={`chip shrink-0 ${cat === c.key ? "chip-active" : "hover:border-neon/40"}`}
            aria-pressed={cat === c.key}
          >
            {c.hi} <span className="opacity-60">· {c.en}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500" aria-live="polite">
        {list.length} परीक्षाएँ · exams
      </p>
      {list.length === 0 ? (
        <div className="glass mt-3 p-8 text-center text-slate-400">कोई परीक्षा नहीं मिली · No exam matches.</div>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => (
            <li key={e.slug}>
              <Link href={`/mock/${e.slug}`} className="glass glass-hover flex h-full flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-neon/10 px-2 py-0.5 font-display text-xs font-bold text-neon">{e.short}</span>
                  {e.popular ? <span className="text-[11px] text-amber-300">★ लोकप्रिय</span> : null}
                </div>
                <p className="mt-2 font-semibold text-white">{e.nameHi}</p>
                <p className="text-xs text-slate-400">{e.name}</p>
                <p className="mt-auto pt-3 text-xs text-slate-400">
                  {e.totalQuestions} Q · {e.totalMarks} अंक · {e.durationMin} मिनट {e.hasNegative ? "· नेगेटिव" : "· no negative"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
