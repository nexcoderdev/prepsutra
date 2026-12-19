"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getHistory, getStreak, weakTopics, type HistoryEntry, type Streak } from "@/lib/store";
import { StartMockButton } from "./StartMockButton";
import { fmtDur, fmtMarks } from "./labels";

function useLocal() {
  const [state, setState] = useState<{ history: HistoryEntry[]; streak: Streak } | null>(null);
  useEffect(() => setState({ history: getHistory(), streak: getStreak() }), []);
  return state;
}

export function StreakBadge() {
  const s = useLocal();
  if (!s) return <span className="skeleton inline-block h-6 w-28" />;
  return (
    <span className="chip !text-sm">
      🔥 {s.streak.current} दिन streak <span className="opacity-60">· best {s.streak.best}</span>
    </span>
  );
}

function topExam(exams: Record<string, number>): string {
  return Object.entries(exams).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "ssc-cgl";
}

export function WeakTopics({ compact = false }: { compact?: boolean }) {
  const s = useLocal();
  if (!s) return <div className="skeleton h-24" />;
  const weak = weakTopics(s.history, compact ? 3 : 6);
  if (weak.length === 0) {
    return <p className="text-sm text-slate-400">2–3 मॉक देने के बाद आपके कमज़ोर टॉपिक यहाँ दिखेंगे। Take a few mocks to see weak topics here.</p>;
  }
  const examForAll = topExam(weak.reduce<Record<string, number>>((acc, w) => {
    for (const [k, v] of Object.entries(w.exams)) acc[k] = (acc[k] ?? 0) + v;
    return acc;
  }, {}));
  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {weak.map((w) => (
          <li key={`${w.subject}:${w.topic}`} className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3 py-2">
            <span className="min-w-0">
              <span className="block truncate text-sm text-white">{w.labelHi}</span>
              <span className="block truncate text-[11px] text-slate-500">
                {w.labelEn} · {w.correct}/{w.correct + w.wrong} सही
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className={`text-sm font-bold tabular-nums ${w.accuracy < 50 ? "text-rose-300" : "text-amber-300"}`}>{w.accuracy}%</span>
              <StartMockButton exam={topExam(w.exams)} type="TOPIC" topics={[`${w.subject}:${w.topic}`]} count={10} label="अभ्यास" variant="link" />
            </span>
          </li>
        ))}
      </ul>
      <StartMockButton
        exam={examForAll}
        type="TOPIC"
        topics={weak.slice(0, 5).map((w) => `${w.subject}:${w.topic}`)}
        count={20}
        label="कमज़ोर टॉपिक्स का मॉक"
        sublabel="Weak-topic practice mock"
        variant="ghost"
        className="w-full"
      />
    </div>
  );
}

export function HistoryList({ limit }: { limit?: number }) {
  const s = useLocal();
  if (!s) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-14" />)}</div>;
  const list = limit ? s.history.slice(0, limit) : s.history;
  if (list.length === 0) return <p className="text-sm text-slate-400">अभी कोई प्रयास नहीं। No attempts yet on this device.</p>;
  return (
    <ul className="space-y-2">
      {list.map((h) => (
        <li key={h.attemptId}>
          <Link href={`/mock/result/${h.attemptId}`} className="glass glass-hover flex items-center justify-between gap-3 px-3 py-2.5">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-white">{h.titleHi}</span>
              <span className="block text-[11px] text-slate-500">
                {new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} · {fmtDur(h.timeTakenSec)} · {h.accuracy}% accuracy
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-display text-lg font-bold text-neon tabular-nums">{fmtMarks(h.score)}</span>
              <span className="block text-[11px] text-slate-500">/ {fmtMarks(h.maxScore)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HistoryStats() {
  const s = useLocal();
  if (!s) return <div className="skeleton h-20" />;
  const h = s.history;
  const tests = h.length;
  const qs = h.reduce((n, x) => n + x.correct + x.wrong + x.skipped, 0);
  const acc = h.length ? Math.round(h.reduce((n, x) => n + x.accuracy, 0) / h.length) : 0;
  const items: Array<[string, string | number]> = [
    ["🔥 Streak", `${s.streak.current} दिन`],
    ["Best streak", `${s.streak.best} दिन`],
    ["Tests", tests],
    ["Questions", qs],
    ["Avg accuracy", `${acc}%`],
  ];
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map(([k, v]) => (
        <div key={k} className="glass px-3 py-3">
          <dt className="text-[11px] text-slate-400">{k}</dt>
          <dd className="font-display text-xl font-bold text-white tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
