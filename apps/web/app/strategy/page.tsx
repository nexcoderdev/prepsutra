import type { Metadata } from "next";
import Link from "next/link";
import { EXAMS, EXAM_CATEGORIES } from "@tk/db";

export const metadata: Metadata = {
  title: "तैयारी की रणनीति — परीक्षा-वार | Preparation Strategy",
  description: "हर सरकारी परीक्षा की तैयारी की रणनीति हिंदी और English में — सेक्शन प्राथमिकता, समय प्रबंधन, नेगेटिव मार्किंग और मॉक विश्लेषण।",
  alternates: { canonical: "/strategy" },
};

const UNIVERSAL: Array<[string, string]> = [
  ["पहले पैटर्न व सिलेबस समझें, फिर पिछले वर्ष के प्रश्न देखें कि कौन-से टॉपिक बार-बार आते हैं।", "Understand pattern + syllabus first, then check which topics repeat in past papers."],
  ["हर मॉक के बाद 2× समय विश्लेषण पर दें: गलत, छोड़े और धीमे प्रश्न दोबारा हल करें।", "Spend twice the test time analysing: redo wrong, skipped and slow questions."],
  ["नेगेटिव मार्किंग में तभी उत्तर दें जब दो विकल्प हटा सकें।", "With negative marking, answer only when you can eliminate two options."],
  ["कमज़ोर टॉपिक्स के छोटे टॉपिक-मॉक रोज़ दें; रोज़ की 10 प्रश्न क्विज़ से streak बनाए रखें।", "Take short topic mocks for weak areas daily; keep a streak with the daily 10-question quiz."],
  ["असली परीक्षा के समय पर फुल मॉक दें ताकि शरीर उसी समय पर सतर्क रहे।", "Take full mocks at the real exam time of day."],
];

export default function StrategyPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-bold text-white">रणनीति <span className="neon-text">· Strategy</span></h1>
        <p className="mt-1 text-slate-400">सामान्य मार्गदर्शन — अंतिम जानकारी आधिकारिक अधिसूचना से लें। General guidance; confirm details in the official notification.</p>
      </header>
      <section className="glass p-5">
        <h2 className="font-display text-lg font-bold text-white">हर परीक्षा के लिए · For every exam</h2>
        <ol className="mt-3 space-y-2">
          {UNIVERSAL.map(([hi, en], i) => (
            <li key={i} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-neon/15 text-xs font-bold text-neon">{i + 1}</span>
              <span>
                <span className="block text-slate-100">{hi}</span>
                <span className="block text-xs text-slate-400">{en}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      {EXAM_CATEGORIES.map((c) => {
        const list = EXAMS.filter((e) => e.category === c.key);
        if (!list.length) return null;
        const sample = list[0]!;
        const generic = sample.strategyHi.slice(-3);
        const genericEn = sample.strategyEn.slice(-3);
        return (
          <section key={c.key} className="glass p-5">
            <h2 className="font-display text-lg font-bold text-white">
              {c.hi} <span className="text-sm font-normal text-slate-400">· {c.en}</span>
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {generic.map((g, i) => (
                <li key={i}>
                  <span className="text-slate-100">{g}</span>
                  <span className="block text-xs text-slate-400">{genericEn[i]}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              {list.map((e) => (
                <Link key={e.slug} href={`/mock/${e.slug}#strategy`} className="chip hover:border-neon/50 hover:text-neon">
                  {e.short} रणनीति →
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
