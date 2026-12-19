import { Suspense } from "react";
import Link from "next/link";
import { EXAMS, EXAM_CATEGORIES, sectionTotals } from "@tk/db";
import { SITE_NAME } from "@tk/db/pure";
import { getRecentActive, getStats } from "@/lib/queries";
import { StatCard, StatCardSkeleton } from "@/components/StatCard";
import { SiteCard, SiteCardSkeleton } from "@/components/SiteCard";
import { StreakBadge } from "@/components/mock/History";
import { TrendingList } from "@/components/mock/TrendingList";
import { CardGridSkeleton } from "@/components/mock/Skeletons";

export const revalidate = 60;

async function Stats() {
  const s = await getStats();
  return (
    <>
      <StatCard label="Total listed" value={s.total} emoji="🗂️" hint="Active + dead" />
      <StatCard label="Active" value={s.active} emoji="✅" hint="Working right now" />
      <StatCard label="Dead" value={s.deleted} emoji="🪦" hint="Failed health checks" />
      <StatCard label="Categories" value={s.categories} emoji="🏷️" hint="With active sites" />
    </>
  );
}

async function Recent() {
  const sites = await getRecentActive(6);
  if (sites.length === 0) {
    return <p className="glass col-span-full p-6 text-center text-slate-400">अभी कोई वेबसाइट नहीं — jald hi aayengi.</p>;
  }
  return (
    <>
      {sites.map((s) => (
        <SiteCard key={s.id} site={s} />
      ))}
    </>
  );
}

const FEATURES: Array<[string, string, string]> = [
  ["♾️", "असीमित नए मॉक", "Fresh mock every time — no repeats on your device"],
  ["⏱️", "असली पैटर्न", "Official sections, sectional timers & negative marking"],
  ["🧠", "हर प्रश्न का विश्लेषण", "Solution, concept, trick, why each option is wrong, % who got it right"],
  ["🌗", "हिंदी + English", "Switch language per question, dark/light test screen"],
];

export default function HomePage() {
  const popular = EXAMS.filter((e) => e.popular).slice(0, 12);
  return (
    <div className="space-y-12">
      <section className="glass relative overflow-hidden px-5 py-10 sm:px-10 sm:py-14">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 animate-floaty rounded-full bg-neon/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-neon-2/20 blur-3xl" />
        <div className="relative">
          <p className="chip w-fit">🆓 Free forever · No login · {EXAMS.length}+ exams</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.1] text-white sm:text-6xl">
            सरकारी परीक्षा का <span className="neon-text">अनलिमिटेड मॉक टेस्ट</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
            SSC, Railway, Bank, UPSC, Defence, UP Police, TET — असली पैटर्न पर हर बार नया मॉक, हिंदी और English में, पूरे विश्लेषण के साथ। {SITE_NAME} बिल्कुल मुफ़्त है।
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/mock" className="btn-primary !px-6 !text-base">
              मॉक टेस्ट शुरू करें →
            </Link>
            <Link href="/mock/daily" prefetch={false} className="btn-ghost">
              आज की 10 प्रश्न क्विज़
            </Link>
            <StreakBadge />
          </div>
          <div className="mt-7 flex flex-wrap gap-2">
            {popular.map((e) => (
              <Link key={e.slug} href={`/mock/${e.slug}`} className="chip hover:border-neon/50 hover:text-neon">
                {e.short}
              </Link>
            ))}
            <Link href="/mock" className="chip !text-neon">
              सभी {EXAMS.length} →
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Features" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {FEATURES.map(([icon, hi, en]) => (
          <div key={hi} className="glass p-4">
            <p aria-hidden className="text-2xl">
              {icon}
            </p>
            <p className="mt-2 font-semibold text-white">{hi}</p>
            <p className="text-xs text-slate-400">{en}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="cat-h">
        <div className="flex items-end justify-between gap-3">
          <h2 id="cat-h" className="section-title">
            श्रेणी अनुसार <span className="text-base font-normal text-slate-400">· By category</span>
          </h2>
          <Link href="/syllabus" className="text-sm font-semibold text-neon hover:underline">
            सिलेबस · Syllabus →
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {EXAM_CATEGORIES.map((c) => {
            const list = EXAMS.filter((e) => e.category === c.key);
            const first = list[0];
            return (
              <Link key={c.key} href={first ? `/mock/${first.slug}` : "/mock"} className="glass glass-hover p-4">
                <p className="font-semibold text-white">{c.hi}</p>
                <p className="text-xs text-slate-400">
                  {c.en} · {list.length} exams
                </p>
                <p className="mt-2 line-clamp-2 text-[11px] text-slate-500">{list.map((e) => e.short).join(" · ")}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="trend-h">
        <h2 id="trend-h" className="section-title">
          ट्रेंडिंग टॉपिक मॉक <span className="text-base font-normal text-slate-400">· Trending</span>
        </h2>
        <div className="mt-4">
          <Suspense fallback={<CardGridSkeleton n={3} />}>
            <TrendingList limit={3} />
          </Suspense>
        </div>
      </section>

      <section className="glass grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            तैयारी की रणनीति <span className="text-sm font-normal text-slate-400">· Strategy</span>
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            हर परीक्षा के लिए सेक्शन प्राथमिकता, समय प्रबंधन और मॉक विश्लेषण — हिंदी व English में। E.g. SSC CGL: {sectionTotals(EXAMS[0]!.sections).questions} questions in {EXAMS[0]!.durationMin} minutes.
          </p>
        </div>
        <Link href="/strategy" className="btn-ghost">
          रणनीति पढ़ें →
        </Link>
      </section>

      <section aria-labelledby="sites-h" className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 id="sites-h" className="section-title">
            मुफ़्त तैयारी वेबसाइटें <span className="text-base font-normal text-slate-400">· Free prep websites</span>
          </h2>
          <Link href="/websites" className="text-sm font-semibold text-neon hover:underline">
            View all
          </Link>
        </div>
        <p className="text-sm text-slate-400">हिंदी परीक्षा-तैयारी की स्वतंत्र मुफ़्त वेबसाइटें, रोज़ जाँची जाती हैं। Independent free Hindi exam-prep websites, health-checked automatically.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Suspense fallback={[0, 1, 2, 3].map((i) => <StatCardSkeleton key={i} />)}>
            <Stats />
          </Suspense>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Suspense fallback={[0, 1, 2, 3, 4, 5].map((i) => <SiteCardSkeleton key={i} />)}>
            <Recent />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
