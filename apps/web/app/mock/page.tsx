import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EXAM_CATEGORIES, listExamSummaries } from "@tk/db";
import { ExamPicker } from "@/components/mock/ExamPicker";
import { HistoryList, StreakBadge, WeakTopics } from "@/components/mock/History";
import { CardGridSkeleton } from "@/components/mock/Skeletons";
import { TrendingList } from "@/components/mock/TrendingList";
import { getBankStats } from "@/lib/mock";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "फ्री मॉक टेस्ट — SSC, Railway, Bank, UPSC, Police, TET | Free Mock Tests",
  description: "हर बार नया, असीमित, मुफ़्त मॉक टेस्ट हिंदी व English में — असली परीक्षा पैटर्न, नेगेटिव मार्किंग, सेक्शनल टाइमर और हर प्रश्न का पूरा विश्लेषण।",
  alternates: { canonical: "/mock" },
};

async function BankLine() {
  const s = await getBankStats();
  if (!s.total) return null;
  return (
    <p className="text-xs text-slate-400">
      प्रश्न बैंक: <b className="text-slate-200">{s.total.toLocaleString("en-IN")}</b> प्रश्न · {(s.bySource.PYQ ?? 0).toLocaleString("en-IN")} PYQ ·{" "}
      {((s.bySource.AI ?? 0) + (s.bySource.VIDEO_TOPIC ?? 0)).toLocaleString("en-IN")} AI · {s.attempts.toLocaleString("en-IN")} attempts
    </p>
  );
}

export default function MockHome({ searchParams }: { searchParams: { daily?: string } }) {
  const exams = listExamSummaries();
  return (
    <div className="space-y-10">
      <section className="glass relative overflow-hidden p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 animate-floaty rounded-full bg-neon/20 blur-3xl" />
        <p className="chip w-fit">🆓 100% फ्री · No login · Hindi + English</p>
        <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
          हर बार <span className="neon-text">नया मॉक टेस्ट</span>
        </h1>
        <p className="mt-3 max-w-2xl text-slate-300">
          {exams.length}+ परीक्षाओं के असली पैटर्न पर असीमित मॉक — टाइमर, सेक्शन, नेगेटिव मार्किंग और हर प्रश्न का विस्तृत हल। Unlimited fresh mocks in the official pattern with
          full per-question analysis.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href="/mock/daily" prefetch={false} className="btn-primary">
            आज की 10 प्रश्न क्विज़ · Daily Quiz
          </Link>
          <Link href="/mock/history" className="btn-ghost">
            मेरा प्रोग्रेस · My progress
          </Link>
          <StreakBadge />
        </div>
        <div className="mt-4">
          <Suspense fallback={null}>
            <BankLine />
          </Suspense>
        </div>
        {searchParams.daily === "unavailable" ? (
          <p className="mt-3 text-sm text-amber-300">आज की क्विज़ अभी उपलब्ध नहीं — थोड़ी देर में फिर देखें। Daily quiz is not available right now.</p>
        ) : null}
      </section>

      <section aria-labelledby="pick-h">
        <h2 id="pick-h" className="section-title">
          परीक्षा चुनें <span className="text-base font-normal text-slate-400">· Pick your exam</span>
        </h2>
        <div className="mt-4">
          <ExamPicker exams={exams} categories={EXAM_CATEGORIES.map((c) => ({ ...c }))} />
        </div>
      </section>

      <section aria-labelledby="trend-h">
        <h2 id="trend-h" className="section-title">
          ट्रेंडिंग टॉपिक मॉक <span className="text-base font-normal text-slate-400">· From new YouTube lessons</span>
        </h2>
        <div className="mt-4">
          <Suspense fallback={<CardGridSkeleton n={3} />}>
            <TrendingList limit={6} />
          </Suspense>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">हाल के प्रयास · Recent attempts</h2>
          <div className="mt-3">
            <HistoryList limit={4} />
          </div>
        </div>
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">कमज़ोर टॉपिक · Weak topics</h2>
          <div className="mt-3">
            <WeakTopics compact />
          </div>
        </div>
      </section>

      <section className="glass p-5 text-sm text-slate-300">
        <h2 className="font-display text-base font-bold text-white">प्रश्न कहाँ से आते हैं? · Where do questions come from?</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <b className="text-emerald-300">PYQ ####</b> — केवल वही प्रश्न जो वर्ष व स्रोत के साथ जोड़े गए हैं। Real previous-year questions, entered with year + source.
          </li>
          <li>
            <b className="text-sky-300">AI · PYQ pattern</b> — AI द्वारा पिछले पेपरों की शैली में बनाए गए नए प्रश्न; हर उत्तर की दूसरी बार AI जाँच होती है। Original AI questions in past-paper style,
            answer-checked twice.
          </li>
          <li>
            <b className="text-fuchsia-300">Trending</b> — नए एग्ज़ाम-प्रेप वीडियो के टॉपिक पर AI प्रश्न। <b className="text-amber-200">Sample</b> — शुरुआती हाथ से लिखे प्रश्न।
          </li>
          <li>
            <b className="text-violet-300">Practice · generated</b> — प्रोग्राम से बने अभ्यास प्रश्न (आकृति वाले रीज़निंग प्रश्न व अंकगणित); उत्तर गणना से निकलता है, AI से नहीं। Program-generated practice
            with computed answers and real figures — never labelled PYQ.
          </li>
        </ul>
      </section>
    </div>
  );
}
