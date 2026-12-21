/** Shared, dependency-free UI helpers (safe for client components). */

export type SourceT = "PYQ" | "AI" | "VIDEO_TOPIC" | "SAMPLE" | "GEN";

export function sourceBadge(q: { source: SourceT | string; pyqStyle?: boolean; year?: number | null; shift?: string | null }): {
  text: string;
  textHi: string;
  tone: "pyq" | "ai" | "video" | "sample" | "gen";
} {
  switch (q.source) {
    case "PYQ":
      return { text: `PYQ ${q.year ?? ""}${q.shift ? ` · ${q.shift}` : ""}`.trim(), textHi: `पिछला वर्ष ${q.year ?? ""}`.trim(), tone: "pyq" };
    case "VIDEO_TOPIC":
      return { text: "AI · Trending topic", textHi: "AI · ट्रेंडिंग टॉपिक", tone: "video" };
    case "SAMPLE":
      return { text: "Sample", textHi: "नमूना प्रश्न", tone: "sample" };
    case "GEN":
      return { text: "Practice · generated", textHi: "अभ्यास · जनरेटेड", tone: "gen" };
    default:
      return q.pyqStyle ? { text: "AI · PYQ pattern", textHi: "AI · PYQ पैटर्न", tone: "ai" } : { text: "AI", textHi: "AI", tone: "ai" };
  }
}

export const TONE_CLASS: Record<"pyq" | "ai" | "video" | "sample" | "gen", string> = {
  gen: "bg-violet-400/15 text-violet-300 ring-1 ring-violet-400/30",
  pyq: "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30",
  ai: "bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30",
  video: "bg-fuchsia-400/15 text-fuchsia-300 ring-1 ring-fuchsia-400/30",
  sample: "bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/30",
};

export const DIFF_LABEL: Record<string, { en: string; hi: string; cls: string }> = {
  EASY: { en: "Easy", hi: "आसान", cls: "text-emerald-300" },
  MEDIUM: { en: "Medium", hi: "मध्यम", cls: "text-amber-300" },
  HARD: { en: "Hard", hi: "कठिन", cls: "text-rose-300" },
};

export function fmtClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const mm = String(m).padStart(2, "0");
  const sss = String(ss).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${sss}` : `${mm}:${sss}`;
}

export function fmtDur(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m < 60) return r ? `${m}m ${r}s` : `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function fmtMarks(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
