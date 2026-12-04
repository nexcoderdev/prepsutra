import { Suspense } from "react";
import Link from "next/link";
import { SITE_NAME } from "@tk/db/pure";
import { getRecentActive, getStats } from "@/lib/queries";
import { StatCard, StatCardSkeleton } from "@/components/StatCard";
import { SiteCard, SiteCardSkeleton } from "@/components/SiteCard";

export const revalidate = 30;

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
    return <p className="col-span-full rounded-2xl bg-white p-6 text-center text-gray-500">अभी कोई वेबसाइट नहीं — jald hi aayengi.</p>;
  }
  return (
    <>
      {sites.map((s) => (
        <SiteCard key={s.id} site={s} />
      ))}
    </>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-orange-400 px-6 py-10 text-white shadow-lg sm:px-10">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{SITE_NAME}</h1>
        <p className="mt-3 text-lg sm:text-xl">हिंदी प्रतियोगी परीक्षाओं की मुफ्त तैयारी — सारी अच्छी वेबसाइटें एक जगह।</p>
        <p className="mt-1 text-white/90">Every free Hindi exam-prep website in one place — mock tests, grammar, current affairs, PYQs and typing.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/websites" className="rounded-xl bg-white px-5 py-3 font-semibold text-brand-700 shadow hover:bg-orange-50">
            Browse websites →
          </Link>
          <Link href="/deleted-websites" className="rounded-xl border border-white/70 px-5 py-3 font-semibold text-white hover:bg-white/10">
            Dead sites
          </Link>
        </div>
      </section>

      <section aria-labelledby="stats-h">
        <h2 id="stats-h" className="sr-only">
          Statistics
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Suspense fallback={[0, 1, 2, 3].map((i) => <StatCardSkeleton key={i} />)}>
            <Stats />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="recent-h">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="recent-h" className="text-xl font-bold">
            नई जोड़ी गई वेबसाइटें <span className="text-base font-normal text-gray-500">· Recently added</span>
          </h2>
          <Link href="/websites" className="text-sm font-semibold text-brand-600 hover:underline">
            View all
          </Link>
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
