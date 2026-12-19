import type { Metadata } from "next";
import Link from "next/link";
import { HistoryList, HistoryStats, WeakTopics } from "@/components/mock/History";

export const metadata: Metadata = { title: "मेरा प्रोग्रेस · My progress", robots: { index: false } };

export default function HistoryPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">मेरा प्रोग्रेस · My progress</h1>
        <p className="text-sm text-slate-400">यह डेटा केवल इसी डिवाइस/ब्राउज़र में सेव है — कोई लॉगिन नहीं। Saved only in this browser.</p>
      </header>
      <HistoryStats />
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">सभी प्रयास · All attempts</h2>
          <div className="mt-3">
            <HistoryList />
          </div>
        </div>
        <div className="space-y-4">
          <div className="glass p-5">
            <h2 className="font-display text-lg font-bold text-white">कमज़ोर टॉपिक · Weak topics</h2>
            <div className="mt-3">
              <WeakTopics />
            </div>
          </div>
          <Link href="/mock/bookmarks" className="glass glass-hover block p-5">
            <span className="font-display text-lg font-bold text-white">★ बुकमार्क प्रश्न · Bookmarks</span>
            <span className="mt-1 block text-sm text-slate-400">सेव किए गए प्रश्न हल सहित दोहराएँ। Revise saved questions with solutions.</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
