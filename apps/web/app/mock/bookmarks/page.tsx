import type { Metadata } from "next";
import { SUBJECTS, TOPICS } from "@tk/db";
import { BookmarksView } from "@/components/mock/Bookmarks";

export const metadata: Metadata = { title: "बुकमार्क · Bookmarks", robots: { index: false } };

export default function BookmarksPage() {
  const topicLabels: Record<string, { en: string; hi: string }> = {};
  for (const [s, topics] of Object.entries(TOPICS)) for (const [t, l] of Object.entries(topics)) topicLabels[`${s}:${t}`] = l;
  const subjectLabels: Record<string, { en: string; hi: string }> = { ...SUBJECTS };
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">★ बुकमार्क प्रश्न · Bookmarked questions</h1>
        <p className="text-sm text-slate-400">इसी ब्राउज़र में सेव। Saved in this browser.</p>
      </header>
      <BookmarksView topicLabels={topicLabels} subjectLabels={subjectLabels} />
    </div>
  );
}
