"use client";

import { useEffect, useState } from "react";
import { getAnonId, getBookmarks } from "@/lib/store";
import { SolutionCard, type SolutionItem } from "./Solutions";

interface ApiQuestion {
  id: string;
  subject: string;
  topic: string;
  subtopic: string | null;
  questionHi: string;
  questionEn: string;
  optionsHi: string[];
  optionsEn: string[];
  stemSvg?: string | null;
  optionSvgs?: string[];
  answerIndex: number;
  explanationHi: string;
  explanationEn: string;
  conceptHi: string | null;
  conceptEn: string | null;
  shortcutHi: string | null;
  shortcutEn: string | null;
  wrongReasonsHi: string[];
  wrongReasonsEn: string[];
  difficulty: string;
  source: SolutionItem["source"];
  pyqStyle: boolean;
  year: number | null;
  shift: string | null;
  sourceRef: string | null;
  verified: boolean;
  idealTimeSec: number | null;
  stats: { attemptCount: number; correctCount: number; totalTimeSec: number; timedCount: number };
}

export function BookmarksView({ topicLabels, subjectLabels }: { topicLabels: Record<string, { en: string; hi: string }>; subjectLabels: Record<string, { en: string; hi: string }> }) {
  const [items, setItems] = useState<SolutionItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const ids = getBookmarks().map((b) => b.qid);
    if (ids.length === 0) {
      setItems([]);
      return;
    }
    fetch(`/api/questions?ids=${ids.slice(0, 100).join(",")}&anon=${encodeURIComponent(getAnonId())}`)
      .then((r) => r.json())
      .then((j: { items?: ApiQuestion[]; error?: string }) => {
        if (!j.items) throw new Error(j.error ?? "error");
        setItems(
          j.items.map((q, i) => {
            const t = topicLabels[`${q.subject}:${q.topic}`] ?? { en: q.topic, hi: q.topic };
            return {
              ...q,
              n: i + 1,
              sectionName: subjectLabels[q.subject]?.en ?? q.subject,
              sectionNameHi: subjectLabels[q.subject]?.hi ?? q.subject,
              topicEn: t.en,
              topicHi: t.hi,
              choice: null,
              status: "review",
              marked: false,
              timeSec: null,
              avgTimeSec: q.stats.timedCount ? Math.round(q.stats.totalTimeSec / q.stats.timedCount) : null,
              idealTimeSec: q.idealTimeSec ?? 45,
              pctCorrect: q.stats.attemptCount ? Math.round((q.stats.correctCount / q.stats.attemptCount) * 100) : null,
              attemptsN: q.stats.attemptCount,
            } satisfies SolutionItem;
          }),
        );
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)));
  }, [topicLabels, subjectLabels]);

  if (err) return <p className="glass p-6 text-center text-rose-300">लोड नहीं हो पाया · Could not load bookmarks ({err})</p>;
  if (!items) return <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-48" />)}</div>;
  if (items.length === 0) return <p className="glass p-8 text-center text-slate-400">अभी कोई बुकमार्क नहीं। रिज़ल्ट पेज पर ☆ Bookmark दबाकर प्रश्न सेव करें।</p>;
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <SolutionCard key={it.id} item={it} />
      ))}
    </div>
  );
}
