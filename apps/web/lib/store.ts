/**
 * Browser-only persistence (localStorage). No login, no personal data:
 * an anonymous id, attempt history, streak, bookmarks, seen questions and UI preferences.
 */

const K = {
  anon: "ps:anon",
  history: "ps:history",
  seen: "ps:seen",
  bookmarks: "ps:bookmarks",
  streak: "ps:streak",
  lang: "ps:lang",
  theme: "ps:testTheme",
  uiTheme: "ps:theme",
  progress: (mockId: string) => `ps:progress:${mockId}`,
} as const;

export type Lang = "hi" | "en";

export interface HistoryTopic {
  subject: string;
  topic: string;
  total: number;
  correct: number;
  wrong: number;
  labelEn: string;
  labelHi: string;
}

export interface HistoryEntry {
  attemptId: string;
  mockId: string;
  examSlug: string;
  title: string;
  titleHi: string;
  type: string;
  score: number;
  maxScore: number;
  accuracy: number;
  correct: number;
  wrong: number;
  skipped: number;
  timeTakenSec: number;
  at: string;
  topics: HistoryTopic[];
}

export interface Streak {
  current: number;
  best: number;
  lastDay: string | null;
}

export interface Bookmark {
  qid: string;
  text: string;
  at: string;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full / disabled — the app keeps working without persistence
  }
}

export function getAnonId(): string {
  let id = read<string | null>(K.anon, null);
  if (!id) {
    const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    id = `a_${rand.replace(/[^a-zA-Z0-9]/g, "").slice(0, 24)}`;
    write(K.anon, id);
  }
  return id;
}

export const getHistory = () => read<HistoryEntry[]>(K.history, []);
export function addHistory(e: HistoryEntry): void {
  const list = getHistory().filter((h) => h.attemptId !== e.attemptId);
  write(K.history, [e, ...list].slice(0, 100));
}

export const getSeen = () => read<string[]>(K.seen, []);
export function addSeen(ids: string[]): void {
  const set = new Set([...ids, ...getSeen()]);
  write(K.seen, [...set].slice(0, 3000));
}

export const getBookmarks = () => read<Bookmark[]>(K.bookmarks, []);
export function isBookmarked(qid: string): boolean {
  return getBookmarks().some((b) => b.qid === qid);
}
export function toggleBookmark(qid: string, text: string): boolean {
  const list = getBookmarks();
  if (list.some((b) => b.qid === qid)) {
    write(K.bookmarks, list.filter((b) => b.qid !== qid));
    return false;
  }
  write(K.bookmarks, [{ qid, text: text.slice(0, 160), at: new Date().toISOString() }, ...list].slice(0, 500));
  return true;
}

/** Today in IST as YYYY-MM-DD. */
export function todayIst(d = new Date()): string {
  return new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function getStreak(): Streak {
  const s = read<Streak>(K.streak, { current: 0, best: 0, lastDay: null });
  // A streak that skipped a day is shown as broken.
  if (s.lastDay && dayDiff(s.lastDay, todayIst()) > 1) return { ...s, current: 0 };
  return s;
}

/** Call after any completed test/quiz. */
export function bumpStreak(): Streak {
  const s = read<Streak>(K.streak, { current: 0, best: 0, lastDay: null });
  const today = todayIst();
  if (s.lastDay === today) return s;
  const current = s.lastDay && dayDiff(s.lastDay, today) === 1 ? s.current + 1 : 1;
  const next = { current, best: Math.max(s.best, current), lastDay: today };
  write(K.streak, next);
  return next;
}

/** UI + default question language. English unless the user picked Hindi (header toggle or test screen). */
export const getLang = () => read<Lang>(K.lang, "en");
export const setLang = (l: Lang) => write(K.lang, l);
export const getTestTheme = () => read<"dark" | "light">(K.theme, "dark");
export const setTestTheme = (t: "dark" | "light") => write(K.theme, t);

/** Site-wide colour themes (CSS variables keyed by html[data-theme]); see globals.css. */
export const UI_THEMES = [
  { id: "dark", en: "Dark", hi: "डार्क", swatch: "linear-gradient(135deg,#03050a 50%,#3cf0ff 50%)" },
  { id: "light", en: "Light", hi: "लाइट", swatch: "linear-gradient(135deg,#f5f7fb 50%,#1d4ed8 50%)" },
  { id: "saffron", en: "Saffron", hi: "केसरिया", swatch: "linear-gradient(135deg,#120a04 50%,#ff9933 50%)" },
  { id: "sepia", en: "Sepia", hi: "सेपिया", swatch: "linear-gradient(135deg,#f4ecd8 50%,#8b5a2b 50%)" },
] as const;
export type UiTheme = (typeof UI_THEMES)[number]["id"];
const THEME_IDS = UI_THEMES.map((t) => t.id) as readonly string[];
export const getUiTheme = (): UiTheme => {
  const t = read<string>(K.uiTheme, "dark");
  return (THEME_IDS.includes(t) ? t : "dark") as UiTheme;
};
export const setUiTheme = (t: UiTheme) => write(K.uiTheme, t);
export function applyUiTheme(t: UiTheme) {
  if (typeof document !== "undefined") document.documentElement.dataset.theme = t;
}
export function applyUiLang(l: Lang) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.lang = l;
  document.documentElement.lang = l;
}

/** Inline <head> script: applies the saved theme + language before first paint (no flash, no hydration mismatch). */
export const PREFS_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage;var t=JSON.parse(s.getItem("ps:theme")||'"dark"');if(["dark","light","saffron","sepia"].indexOf(t)<0)t="dark";d.dataset.theme=t;var l=JSON.parse(s.getItem("ps:lang")||'"en"');if(l!=="hi")l="en";d.dataset.lang=l;d.lang=l;}catch(e){}})();`;

export interface Progress {
  answers: Record<string, number | null>;
  marked: string[];
  visited: string[];
  timeMs: Record<string, number>;
  index: number;
  paper: number;
  /** remaining seconds for the current paper / whole test when saved */
  remaining: number;
  savedAt: number;
  started: boolean;
}

export const getProgress = (mockId: string) => read<Progress | null>(K.progress(mockId), null);
export const saveProgress = (mockId: string, p: Progress) => write(K.progress(mockId), p);
export function clearProgress(mockId: string): void {
  if (typeof window !== "undefined") window.localStorage.removeItem(K.progress(mockId));
}

/** Aggregate weak topics across all attempts (lowest accuracy first, minimum 2 answered). */
export function weakTopics(history: HistoryEntry[], limit = 5) {
  const agg = new Map<string, HistoryTopic & { exams: Record<string, number> }>();
  for (const h of history) {
    for (const t of h.topics ?? []) {
      const k = `${t.subject}:${t.topic}`;
      const cur = agg.get(k) ?? { ...t, total: 0, correct: 0, wrong: 0, exams: {} };
      cur.total += t.total;
      cur.correct += t.correct;
      cur.wrong += t.wrong;
      cur.exams[h.examSlug] = (cur.exams[h.examSlug] ?? 0) + 1;
      agg.set(k, cur);
    }
  }
  return [...agg.values()]
    .filter((t) => t.correct + t.wrong >= 2)
    .map((t) => ({ ...t, accuracy: Math.round((t.correct / Math.max(1, t.correct + t.wrong)) * 100) }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total)
    .slice(0, limit);
}

const REPORTED = "ps:reported";
export const getReported = () => read<string[]>(REPORTED, []);
export function addReported(qid: string): void {
  write(REPORTED, [qid, ...getReported().filter((x) => x !== qid)].slice(0, 1000));
}

const SCRATCH_HINT = "ps:scratchHint";
export const scratchHintSeen = () => read<boolean>(SCRATCH_HINT, false);
export const markScratchHintSeen = () => write(SCRATCH_HINT, true);
