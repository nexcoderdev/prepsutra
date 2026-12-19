import type { Metadata } from "next";
import Link from "next/link";
import { EXAMS, EXAM_CATEGORIES, sectionSyllabus, sectionTotals } from "@tk/db";

export const metadata: Metadata = {
  title: "सिलेबस — सभी सरकारी परीक्षाएँ | Exam Syllabus (Hindi + English)",
  description: "SSC, Railway, Bank, UPSC, Defence, UP, Teaching और Police परीक्षाओं का सेक्शन-वार सिलेबस व पैटर्न, हिंदी और English में।",
  alternates: { canonical: "/syllabus" },
};

export default function SyllabusPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-bold text-white">सिलेबस <span className="neon-text">· Syllabus</span></h1>
        <p className="mt-1 text-slate-400">हर परीक्षा का सेक्शन-वार सिलेबस। आधिकारिक अधिसूचना से सत्यापित करें। Verify with the official notification.</p>
      </header>
      {EXAM_CATEGORIES.map((c) => {
        const list = EXAMS.filter((e) => e.category === c.key);
        if (!list.length) return null;
        return (
          <section key={c.key} aria-labelledby={`c-${c.key}`}>
            <h2 id={`c-${c.key}`} className="section-title">
              {c.hi} <span className="text-base font-normal text-slate-400">· {c.en}</span>
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {list.map((e) => (
                <details key={e.slug} className="glass group p-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-2">
                    <span>
                      <span className="block font-semibold text-white">{e.nameHi}</span>
                      <span className="block text-xs text-slate-400">
                        {e.name} · {sectionTotals(e.sections).questions} Q · {e.durationMin} min
                      </span>
                    </span>
                    <span className="text-neon group-open:rotate-180">▾</span>
                  </summary>
                  <div className="mt-3 space-y-3">
                    {e.sections.map((s) => {
                      const syl = sectionSyllabus(s);
                      return (
                        <div key={s.id}>
                          <p className="text-sm font-semibold text-slate-200">
                            {s.nameHi} <span className="text-xs font-normal text-slate-500">({s.questions} Q)</span>
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{syl.hi.join(" · ")}</p>
                        </div>
                      );
                    })}
                    <Link href={`/mock/${e.slug}#syllabus`} className="inline-block text-sm font-semibold text-neon hover:underline">
                      पूरा विवरण + मॉक → Full details & mocks
                    </Link>
                  </div>
                </details>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
