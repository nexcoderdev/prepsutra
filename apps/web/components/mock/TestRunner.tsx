"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addHistory,
  applyUiLang,
  addSeen,
  bumpStreak,
  clearProgress,
  getAnonId,
  getLang,
  getProgress,
  getTestTheme,
  saveProgress,
  setLang as persistLang,
  setTestTheme,
  type Lang,
  type Progress,
} from "@/lib/store";
import { DIFF_LABEL, OPTION_LETTERS, TONE_CLASS, fmtClock, fmtDur, fmtMarks, sourceBadge, type SourceT } from "./labels";
import { MathText } from "./MathText";
import { Figure } from "./Figure";
import { ReportButton } from "./ReportButton";
import { Scratchpad } from "./Scratchpad";
import { Calculator } from "./Calculator";

export interface TestQuestion {
  id: string;
  subject: string;
  topic: string;
  subtopic: string | null;
  questionHi: string;
  questionEn: string;
  optionsHi: string[];
  optionsEn: string[];
  difficulty: string;
  source: SourceT;
  pyqStyle: boolean;
  year: number | null;
  shift: string | null;
  stemSvg?: string | null;
  optionSvgs?: string[];
}
export interface TestSection {
  id: string;
  name: string;
  nameHi: string;
  count: number;
  marks: number;
  negative: number;
  qualifying?: boolean;
}
export interface TestPaper {
  id: string;
  name: string;
  nameHi: string;
  timeSec: number;
  sectionIds: string[];
}
export interface TestMock {
  id: string;
  examSlug: string;
  type: string;
  title: string;
  titleHi: string;
  durationSec: number;
  sections: TestSection[];
  papers: TestPaper[] | null;
  sourceRef: string | null;
}

type Phase = "intro" | "test" | "submitting" | "error";

export function TestRunner({
  mock,
  questions,
  examName,
  examNameHi,
  topupExam,
  calculatorAllowed = false,
}: {
  mock: TestMock;
  questions: TestQuestion[];
  examName: string;
  examNameHi: string;
  topupExam: string | null;
  calculatorAllowed?: boolean;
}) {
  const router = useRouter();

  // ---- static structure -------------------------------------------------
  const sectionOf = useMemo(() => {
    const out: TestSection[] = [];
    let i = 0;
    for (const s of mock.sections) for (let n = 0; n < s.count && i < questions.length; n++, i++) out.push(s);
    while (out.length < questions.length) out.push(mock.sections[mock.sections.length - 1]!);
    return out;
  }, [mock.sections, questions.length]);

  const papers: TestPaper[] = useMemo(
    () => (mock.papers?.length ? mock.papers : [{ id: "main", name: "", nameHi: "", timeSec: mock.durationSec, sectionIds: mock.sections.map((s) => s.id) }]),
    [mock.papers, mock.durationSec, mock.sections],
  );
  const multiPaper = papers.length > 1;
  const paperIndexesOf = useCallback(
    (p: number) => questions.map((_, i) => i).filter((i) => papers[p]!.sectionIds.includes(sectionOf[i]!.id)),
    [questions, papers, sectionOf],
  );

  // ---- state ------------------------------------------------------------
  const [phase, setPhase] = useState<Phase>("intro");
  const [lang, setLangState] = useState<Lang>("en");
  const [qLang, setQLang] = useState<Record<string, Lang>>({});
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [paper, setPaper] = useState(0);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [remaining, setRemaining] = useState(papers[0]!.timeSec);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | "paper" | "submit">(null);
  const [error, setError] = useState<string | null>(null);
  const [resume, setResume] = useState<Progress | null>(null);
  const [scratch, setScratch] = useState(false);
  const [calc, setCalc] = useState(false);
  const [qTick, setQTick] = useState(0);
  const [slide, setSlide] = useState<"l" | "r" | null>(null);
  const timeMs = useRef<Record<string, number>>({});
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastTick = useRef<number>(0);
  const submitting = useRef(false);

  useEffect(() => {
    setLangState(getLang());
    setTheme(getTestTheme());
    const p = getProgress(mock.id);
    if (p?.started) setResume(p);
  }, [mock.id]);

  const paperIdx = useMemo(() => paperIndexesOf(paper), [paperIndexesOf, paper]);
  const q = questions[idx]!;
  const sec = sectionOf[idx]!;
  const curLang: Lang = qLang[q.id] ?? lang;

  // ---- persistence ------------------------------------------------------
  const snapshot = useCallback(
    (): Progress => ({
      answers,
      marked: [...marked],
      visited: [...visited],
      timeMs: timeMs.current,
      index: idx,
      paper,
      remaining,
      savedAt: Date.now(),
      started: true,
    }),
    [answers, marked, visited, idx, paper, remaining],
  );
  useEffect(() => {
    if (phase === "test") saveProgress(mock.id, snapshot());
  }, [phase, mock.id, snapshot]);
  // Also save when the tab is hidden or closed (phone lock, app switch), so a reload resumes exactly here.
  const snapRef = useRef(snapshot);
  snapRef.current = snapshot;
  useEffect(() => {
    if (phase !== "test") return;
    const save = () => saveProgress(mock.id, snapRef.current());
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, [phase, mock.id]);

  // ---- timer ------------------------------------------------------------
  const submitRef = useRef<() => void>(() => undefined);
  const nextPaperRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    if (phase !== "test") return;
    lastTick.current = Date.now();
    const t = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTick.current;
      lastTick.current = now;
      if (document.visibilityState === "visible") {
        const id = questions[idxRef.current]?.id;
        if (id) timeMs.current[id] = (timeMs.current[id] ?? 0) + delta;
      }
      setQTick((n) => n + 1);
      setRemaining((r) => {
        const next = r - delta / 1000;
        if (next <= 0) {
          setTimeout(() => (paperRef.current < papers.length - 1 ? nextPaperRef.current() : submitRef.current()), 0);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, questions, papers.length]);
  const idxRef = useRef(idx);
  idxRef.current = idx;
  const paperRef = useRef(paper);
  paperRef.current = paper;

  // ---- actions ----------------------------------------------------------
  const go = useCallback(
    (i: number) => {
      if (!paperIdx.includes(i)) return;
      setSlide(i > idxRef.current ? "l" : i < idxRef.current ? "r" : null);
      setIdx(i);
      setVisited((v) => (v.has(questions[i]!.id) ? v : new Set(v).add(questions[i]!.id)));
      setPaletteOpen(false);
    },
    [paperIdx, questions],
  );
  const posInPaper = paperIdx.indexOf(idx);
  const next = () => go(paperIdx[Math.min(paperIdx.length - 1, posInPaper + 1)]!);
  const prev = () => go(paperIdx[Math.max(0, posInPaper - 1)]!);
  const choose = (c: number) => setAnswers((a) => ({ ...a, [q.id]: a[q.id] === c ? null : c }));
  const clear = () => setAnswers((a) => ({ ...a, [q.id]: null }));
  const toggleMark = () =>
    setMarked((m) => {
      const n = new Set(m);
      if (n.has(q.id)) n.delete(q.id);
      else n.add(q.id);
      return n;
    });
  const markAndNext = () => {
    setMarked((m) => new Set(m).add(q.id));
    next();
  };

  const start = (fromResume: boolean) => {
    if (fromResume && resume) {
      // Like a real CBT after a disconnection, time away from the test (beyond 30 s) is not charged.
      const elapsed = Math.min(30, Math.max(0, (Date.now() - resume.savedAt) / 1000));
      setAnswers(resume.answers);
      setMarked(new Set(resume.marked));
      setVisited(new Set(resume.visited));
      timeMs.current = resume.timeMs ?? {};
      setPaper(resume.paper);
      setIdx(resume.index);
      setRemaining(Math.max(1, resume.remaining - elapsed));
    } else {
      clearProgress(mock.id);
      timeMs.current = {};
      setAnswers({});
      setMarked(new Set());
      const first = paperIndexesOf(0)[0] ?? 0;
      setVisited(new Set([questions[first]!.id]));
      setPaper(0);
      setIdx(first);
      setRemaining(papers[0]!.timeSec);
    }
    setPhase("test");
    // Background: keep the bank growing for this exam (throttled server-side, no-op without AI env).
    if (topupExam && !fromResume) {
      fetch("/api/mock/topup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ exam: topupExam }), keepalive: true }).catch(() => undefined);
    }
  };

  const nextPaper = useCallback(() => {
    setConfirm(null);
    const p = paperRef.current + 1;
    if (p >= papers.length) return;
    const first = paperIndexesOf(p)[0] ?? 0;
    setPaper(p);
    setIdx(first);
    setVisited((v) => new Set(v).add(questions[first]!.id));
    setRemaining(papers[p]!.timeSec);
  }, [papers, paperIndexesOf, questions]);
  nextPaperRef.current = nextPaper;

  const submit = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    setConfirm(null);
    setPhase("submitting");
    setError(null);
    const payload = {
      mockId: mock.id,
      anonId: getAnonId(),
      answers: questions.map((x) => ({
        qid: x.id,
        choice: answers[x.id] ?? null,
        timeMs: Math.round(timeMs.current[x.id] ?? 0),
        marked: marked.has(x.id),
        visited: visited.has(x.id),
      })),
    };
    try {
      const res = await fetch("/api/attempt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const j = (await res.json()) as { id?: string; error?: string; score: number; maxScore: number; accuracy: number; correct: number; wrong: number; skipped: number; timeTakenSec: number; topics: [] };
      if (!res.ok || !j.id) throw new Error(j.error ?? `HTTP ${res.status}`);
      addHistory({
        attemptId: j.id,
        mockId: mock.id,
        examSlug: mock.examSlug,
        title: mock.title,
        titleHi: mock.titleHi,
        type: mock.type,
        score: j.score,
        maxScore: j.maxScore,
        accuracy: j.accuracy,
        correct: j.correct,
        wrong: j.wrong,
        skipped: j.skipped,
        timeTakenSec: j.timeTakenSec,
        at: new Date().toISOString(),
        topics: j.topics,
      });
      addSeen(questions.map((x) => x.id));
      bumpStreak();
      clearProgress(mock.id);
      router.push(`/mock/result/${j.id}`);
    } catch (e) {
      submitting.current = false;
      setError(e instanceof Error ? e.message : String(e));
      setPhase("error");
    }
  }, [answers, marked, visited, mock, questions, router]);
  submitRef.current = submit;

  // ---- keyboard shortcuts (desktop) -------------------------------------
  useEffect(() => {
    if (phase !== "test") return;
    const onKey = (e: KeyboardEvent) => {
      if (confirm || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      const n = ["1", "2", "3", "4"].indexOf(k) !== -1 ? Number(k) - 1 : ["a", "b", "c", "d"].indexOf(k);
      if (n >= 0) choose(n);
      else if (k === "arrowright" || k === "n") next();
      else if (k === "arrowleft" || k === "p") prev();
      else if (k === "m") toggleMark();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---- derived counts ---------------------------------------------------
  const statusOf = (id: string) => {
    const a = answers[id] !== undefined && answers[id] !== null;
    const m = marked.has(id);
    if (a && m) return "answered-marked";
    if (m) return "marked";
    if (a) return "answered";
    if (visited.has(id)) return "not-answered";
    return "not-visited";
  };
  const counts = useMemo(() => {
    const c = { answered: 0, "answered-marked": 0, marked: 0, "not-answered": 0, "not-visited": 0 } as Record<string, number>;
    for (const i of paperIdx) c[statusOf(questions[i]!.id)]!++;
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, marked, visited, paperIdx, questions]);
  const totalAnswered = questions.filter((x) => answers[x.id] !== undefined && answers[x.id] !== null).length;

  const flipTheme = () => {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t);
    setTestTheme(t);
  };
  const flipLang = () => {
    const l: Lang = lang === "hi" ? "en" : "hi";
    setLangState(l);
    persistLang(l);
    applyUiLang(l);
    setQLang({});
  };

  // Submit again by itself when the connection comes back (answers are already saved on the device).
  useEffect(() => {
    if (phase !== "error") return;
    const retry = () => void submitRef.current();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [phase]);

  // ---- swipe left / right between questions (mobile) --------------------
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) touch.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Date.now() - start.t < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) {
      if (dx < 0) next();
      else prev();
    }
  };

  // Keep the active section tab in view when moving across sections.
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-sec="${sec.id}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [sec.id, phase]);

  const qText = curLang === "hi" ? q.questionHi : q.questionEn;
  const opts = curLang === "hi" ? q.optionsHi : q.optionsEn;
  const figOpts = Boolean(q.optionSvgs && q.optionSvgs.length === 4 && q.optionSvgs.every(Boolean));
  const badge = sourceBadge(q);
  const lowTime = remaining < 60;
  const sectionTabs = mock.sections.filter((s) => papers[paper]!.sectionIds.includes(s.id));
  const firstOfSection = (sid: string) => paperIdx.find((i) => sectionOf[i]!.id === sid);
  const answeredIn = (sid: string) => paperIdx.filter((i) => sectionOf[i]!.id === sid && answers[questions[i]!.id] != null).length;
  const totalIn = (sid: string) => paperIdx.filter((i) => sectionOf[i]!.id === sid).length;
  const paperAnswered = paperIdx.filter((i) => answers[questions[i]!.id] != null).length;
  const qSec = Math.floor((timeMs.current[q.id] ?? 0) / 1000);
  void qTick;

  // ---- render -----------------------------------------------------------
  return (
    <div className="ps-test fixed inset-0 z-50 flex flex-col overflow-hidden" data-theme={theme}>
      {/* Sticky header: title, timer, language, theme, palette */}
      <header className="ps-head relative z-20 border-b border-[var(--t-border)]">
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold leading-tight">{lang === "hi" ? examNameHi : examName}</p>
            <p className="truncate text-[11px] text-[var(--t-muted)]">
              {lang === "hi" ? mock.titleHi : mock.title}
              {multiPaper && phase === "test" ? ` · ${lang === "hi" ? papers[paper]!.nameHi : papers[paper]!.name}` : ""}
            </p>
          </div>
          {phase === "test" ? (
            <span className={`ps-timer ${lowTime ? "ps-timer-low" : ""}`} role="timer" aria-live="off" aria-label={`Time left ${fmtClock(remaining)}`}>
              <span className="hidden text-[10px] font-semibold uppercase tracking-wide opacity-80 sm:inline">{lang === "hi" ? "शेष समय" : "Time Left"}</span>
              <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2.5M9 2h6" />
              </svg>
              {fmtClock(remaining)}
            </span>
          ) : null}
          <button type="button" onClick={flipLang} className="ps-icon-btn text-[11px] font-bold" aria-label="Switch language for all questions">
            {lang === "hi" ? "अ/A" : "A/अ"}
          </button>
          <button type="button" onClick={flipTheme} className="ps-icon-btn" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? (
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            ) : (
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            )}
          </button>
          {phase === "test" ? (
            <button type="button" onClick={() => setPaletteOpen(true)} className="ps-icon-btn gap-1 px-2.5 text-[12px] font-bold lg:hidden" aria-label="Open question palette">
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              {totalAnswered}/{questions.length}
            </button>
          ) : null}
        </div>
        {phase === "test" ? (
          <>
            {/* Overall progress of this paper */}
            <div className="h-[3px] w-full bg-[var(--t-panel-2)]" aria-hidden>
              <div className="ps-progress h-full transition-[width] duration-300" style={{ width: `${(paperAnswered / Math.max(1, paperIdx.length)) * 100}%` }} />
            </div>
            {/* Section tabs with per-section progress */}
            <div ref={tabsRef} className="ps-scroll-x flex gap-1.5 overflow-x-auto px-2 py-2" role="tablist" aria-label="Sections">
              {sectionTabs.map((s) => {
                const activeTab = s.id === sec.id;
                const done = answeredIn(s.id);
                const total = totalIn(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab}
                    onClick={() => {
                      const f = firstOfSection(s.id);
                      if (f !== undefined) go(f);
                    }}
                    data-sec={s.id}
                    className={`ps-sec-tab ${activeTab ? "ps-sec-tab-on" : ""}`}
                  >
                    <span className="max-w-[9.5rem] truncate">{lang === "hi" ? s.nameHi : s.name}</span>
                    <span className="ps-sec-count">
                      {done}/{total}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </header>

      {phase === "intro" ? (
        <Intro
          mock={mock}
          papers={papers}
          questions={questions.length}
          lang={lang}
          resume={resume}
          calculatorAllowed={calculatorAllowed}
          onStart={start}
          onExit={() => router.back()}
        />
      ) : null}

      {phase === "submitting" || phase === "error" ? (
        <div className="grid flex-1 place-items-center p-6 text-center">
          {phase === "submitting" ? (
            <div>
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[var(--t-accent)] border-t-transparent" />
              <p className="mt-4 font-semibold">जमा हो रहा है… Submitting your answers</p>
            </div>
          ) : (
            <div className="max-w-sm">
              <p className="text-lg font-semibold">जमा नहीं हो पाया · Could not submit</p>
              <p className="mt-2 text-sm text-[var(--t-muted)]">
                {error}. आपके उत्तर इस डिवाइस पर सुरक्षित हैं; इंटरनेट लौटते ही अपने आप फिर से जमा होंगे। Your answers are saved on this device and will be re-sent when you are back online.
              </p>
              <button type="button" onClick={() => void submit()} className="mt-4 rounded-xl bg-[var(--t-accent)] px-5 py-3 font-semibold text-[var(--t-accent-ink)]">
                फिर से जमा करें · Retry submit
              </button>
            </div>
          )}
        </div>
      ) : null}

      {phase === "test" ? (
        <div className="flex min-h-0 flex-1">
          <div className="relative flex min-w-0 flex-1 flex-col">
            {/* Question */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-40 pt-3 sm:px-6 sm:pb-28" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <div key={q.id} className={`mx-auto max-w-3xl ${slide === "l" ? "ps-in-left" : slide === "r" ? "ps-in-right" : ""}`}>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--t-muted)]">
                  <span className="ps-qno">
                    {lang === "hi" ? "प्रश्न" : "Question No."} {posInPaper + 1}
                    <span className="font-medium text-[var(--t-muted)]">/{paperIdx.length}</span>
                  </span>
                  <span className="ps-chip">
                    <b className="text-emerald-500">+{fmtMarks(sec.marks)}</b>
                    {sec.negative ? <b className="ml-1 text-rose-500">−{fmtMarks(sec.negative)}</b> : null}
                  </span>
                  <span className={`ps-chip ${DIFF_LABEL[q.difficulty]?.cls ?? ""}`}>{lang === "hi" ? DIFF_LABEL[q.difficulty]?.hi : DIFF_LABEL[q.difficulty]?.en}</span>
                  <span className={`badge ${TONE_CLASS[badge.tone]}`}>{lang === "hi" ? badge.textHi : badge.text}</span>
                  <span className="ps-chip tabular-nums" title="Time on this question">
                    ⏱ {fmtDur(qSec)}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <label className="ps-mini-btn gap-1.5">
                    <span className="text-[var(--t-muted)]">{curLang === "hi" ? "भाषा" : "View in"}</span>
                    <select
                      value={curLang}
                      onChange={(e) => setQLang((m) => ({ ...m, [q.id]: e.target.value as Lang }))}
                      className="ps-lang-select"
                      aria-label="Question language"
                    >
                      <option value="en">English</option>
                      <option value="hi">हिंदी</option>
                    </select>
                  </label>
                  <button type="button" onClick={() => setScratch(true)} className="ps-mini-btn" aria-label="Open rough work sheet">
                    ✎ {lang === "hi" ? "रफ़" : "Rough"}
                  </button>
                  {calculatorAllowed ? (
                    <button type="button" onClick={() => setCalc((c) => !c)} className={`ps-mini-btn ${calc ? "ps-mini-on" : ""}`} aria-pressed={calc}>
                      ⌗ Calc
                    </button>
                  ) : null}
                  <ReportButton qid={q.id} mockId={mock.id} className="ps-mini-btn ml-auto" />
                </div>
                <MathText as="h2" text={qText} lang={curLang} className="ps-question mt-3" />
                {q.stemSvg ? <Figure svg={q.stemSvg} label={curLang === "hi" ? "प्रश्न आकृति" : "Question figure"} /> : null}
                <div className={`mt-4 grid gap-2.5 ${figOpts ? "grid-cols-2" : ""}`} role="radiogroup" aria-label="Options">
                  {opts.map((o, i) => {
                    const sel = answers[q.id] === i;
                    const fig = figOpts ? q.optionSvgs![i] : "";
                    return (
                      <button key={i} type="button" role="radio" aria-checked={sel} aria-label={fig ? `${OPTION_LETTERS[i]}: ${o}` : undefined} onClick={() => choose(i)} className={`ps-opt ${fig ? "ps-opt-fig" : ""} ${sel ? "ps-opt-on" : ""}`} lang={curLang}>
                        <span className="ps-opt-key">{OPTION_LETTERS[i]}</span>
                        {fig ? <Figure svg={fig} label={o} variant="option" /> : <MathText text={o} className="min-w-0 flex-1 pt-[3px] [overflow-wrap:anywhere]" />}
                        {sel ? (
                          <svg aria-hidden viewBox="0 0 24 24" className="mt-1 h-4 w-4 shrink-0 text-[var(--t-accent)]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12l5 5L20 7" />
                          </svg>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                {marked.has(q.id) ? <p className="mt-3 text-xs font-semibold text-violet-500">★ रिव्यू के लिए चिह्नित · Marked for review</p> : null}
                <p className="mt-6 hidden text-[11px] text-[var(--t-muted)] lg:block">Keys: 1–4 / A–D choose · ← → navigate · M mark for review</p>
                <p className="mt-6 text-center text-[11px] text-[var(--t-muted)] lg:hidden">← स्वाइप करें · swipe for next / previous →</p>
              </div>
            </div>

            {/* Bottom actions — CBT order: Mark for Review & Next · Clear Response | Save & Next · Submit */}
            <div className="ps-bottom absolute inset-x-0 bottom-0 z-10 border-t border-[var(--t-border)] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
              <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-1.5 sm:flex-nowrap">
                <div className="flex w-full gap-1.5 sm:w-auto sm:flex-1">
                  <button type="button" onClick={markAndNext} className={`ps-act ps-act-review flex-1 px-3 text-xs ${marked.has(q.id) ? "ps-act-mark" : ""}`}>
                    {lang === "hi" ? "रिव्यू के लिए चिह्नित करें और आगे" : "Mark for Review & Next"}
                  </button>
                  <button type="button" onClick={clear} className="ps-act flex-1 px-3 text-xs sm:flex-none">
                    {lang === "hi" ? "उत्तर साफ़ करें" : "Clear Response"}
                  </button>
                </div>
                <div className="flex w-full gap-1.5 sm:w-auto">
                  <button type="button" onClick={prev} disabled={posInPaper <= 0} className="ps-act w-11 shrink-0 disabled:opacity-35" aria-label="Previous question">
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => (posInPaper < paperIdx.length - 1 ? next() : setConfirm(paper < papers.length - 1 ? "paper" : "submit"))}
                    className="ps-act ps-act-save flex-[1.4] px-4 text-xs sm:flex-none"
                  >
                    {lang === "hi" ? "सेव करें और आगे" : "Save & Next"}
                  </button>
                  <button type="button" onClick={() => setConfirm(paper < papers.length - 1 ? "paper" : "submit")} className="ps-act ps-act-submit flex-1 px-4 text-xs sm:flex-none">
                    {paper < papers.length - 1 ? (lang === "hi" ? "पेपर जमा करें" : "Submit Paper") : lang === "hi" ? "जमा करें" : "Submit"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Palette: sidebar on desktop, solid bottom sheet on mobile */}
          <aside className={`ps-palette ${paletteOpen ? "ps-palette-open" : ""} flex-col lg:static lg:flex lg:w-72`} aria-label="Question palette" aria-hidden={!paletteOpen ? undefined : false}>
            <div className="flex items-center justify-between border-b border-[var(--t-border)] px-4 py-2.5">
              <p className="text-sm font-bold">{lang === "hi" ? "प्रश्न पैलेट" : "Question Palette"}</p>
              <button type="button" onClick={() => setPaletteOpen(false)} className="ps-icon-btn lg:hidden" aria-label="Close palette">
                ✕
              </button>
            </div>
            <Legend counts={counts} lang={lang} />
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
              {sectionTabs.map((s) => {
                const list = paperIdx.filter((i) => sectionOf[i]!.id === s.id);
                return (
                  <div key={s.id} className="mt-3">
                    <p className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[var(--t-muted)]">
                      <span className="truncate">{lang === "hi" ? s.nameHi : s.name}</span>
                      <span className="tabular-nums">
                        {answeredIn(s.id)}/{list.length}
                      </span>
                    </p>
                    <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-7 lg:grid-cols-6">
                      {list.map((i) => {
                        const st = statusOf(questions[i]!.id);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => go(i)}
                            className={`ps-pal ${PALETTE_CLASS[st]} ${i === idx ? "ps-pal-current" : ""}`}
                            aria-label={`Question ${paperIdx.indexOf(i) + 1}: ${STATUS_LABEL[st]}`}
                            aria-current={i === idx ? "true" : undefined}
                          >
                            {paperIdx.indexOf(i) + 1}
                            {st === "answered-marked" ? <span className="ps-pal-tick" aria-hidden>✓</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-[var(--t-border)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => setConfirm(paper < papers.length - 1 ? "paper" : "submit")} className="ps-act ps-act-submit w-full text-sm">
                {paper < papers.length - 1 ? (lang === "hi" ? "यह पेपर जमा करें" : "Submit Paper") : lang === "hi" ? "टेस्ट जमा करें" : "Submit Test"}
              </button>
            </div>
          </aside>
          {paletteOpen ? <div className="ps-backdrop fixed inset-0 z-40 lg:hidden" onClick={() => setPaletteOpen(false)} aria-hidden /> : null}
          {scratch ? <Scratchpad qid={q.id} theme={theme} onClose={() => setScratch(false)} /> : null}
          {calc && calculatorAllowed ? <Calculator onClose={() => setCalc(false)} /> : null}
        </div>
      ) : null}

      {confirm ? (
        <div className="ps-backdrop fixed inset-0 z-[60] grid place-items-end p-3 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="confirm-h">
          <div className="ps-sheet w-full max-w-md rounded-2xl border p-5">
            <h3 id="confirm-h" className="text-lg font-bold">
              {confirm === "paper" ? "यह पेपर जमा करें? · Submit this paper?" : "टेस्ट जमा करें? · Submit the test?"}
            </h3>
            <p className="mt-1 text-sm text-[var(--t-muted)]">
              {confirm === "paper" ? "जमा करने के बाद इस पेपर पर वापस नहीं जा सकते। You cannot return to this paper." : "जमा करने के बाद उत्तर नहीं बदले जा सकते। Answers cannot be changed after submitting."}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <Stat k="उत्तर दिए · Answered" v={counts.answered! + counts["answered-marked"]!} tone="text-emerald-500" />
              <Stat k="रिव्यू · Marked" v={counts.marked! + counts["answered-marked"]!} tone="text-violet-500" />
              <Stat k="छोड़े · Not answered" v={counts["not-answered"]!} tone="text-rose-500" />
              <Stat k="नहीं देखे · Not visited" v={counts["not-visited"]!} />
            </dl>
            <div className="mt-3 max-h-48 overflow-auto rounded-xl border border-[var(--t-border)]">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[var(--t-panel-2)] text-[10px] uppercase text-[var(--t-muted)]">
                  <tr>
                    <th className="px-2 py-1.5">{lang === "hi" ? "खंड" : "Section"}</th>
                    <th className="px-1 py-1.5 text-right" title="Answered">Ans</th>
                    <th className="px-1 py-1.5 text-right" title="Not answered">N/A</th>
                    <th className="px-1 py-1.5 text-right" title="Marked for review">Rev</th>
                    <th className="px-2 py-1.5 text-right" title="Not visited">N/V</th>
                  </tr>
                </thead>
                <tbody>
                  {sectionTabs.map((s) => {
                    const c = { a: 0, n: 0, m: 0, v: 0 };
                    for (const i of paperIdx) {
                      if (sectionOf[i]!.id !== s.id) continue;
                      const st = statusOf(questions[i]!.id);
                      if (st === "answered" || st === "answered-marked") c.a++;
                      if (st === "not-answered") c.n++;
                      if (st === "marked" || st === "answered-marked") c.m++;
                      if (st === "not-visited") c.v++;
                    }
                    return (
                      <tr key={s.id} className="border-t border-[var(--t-border)]">
                        <td className="max-w-[9rem] truncate px-2 py-1.5">{lang === "hi" ? s.nameHi : s.name}</td>
                        <td className="px-1 py-1.5 text-right text-emerald-500">{c.a}</td>
                        <td className="px-1 py-1.5 text-right text-rose-500">{c.n}</td>
                        <td className="px-1 py-1.5 text-right text-violet-500">{c.m}</td>
                        <td className="px-2 py-1.5 text-right">{c.v}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirm(null)} className="ps-act flex-1 text-sm">
                वापस · Back
              </button>
              <button type="button" onClick={() => (confirm === "paper" ? nextPaper() : void submit())} className="ps-act ps-act-submit flex-1 text-sm">
                हाँ, जमा करें · Submit
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** TCS iON / SSC CBT palette states: grey square, red, green, purple circle, purple circle with a green tick. */
const PALETTE_CLASS: Record<string, string> = {
  answered: "ps-pal-answered",
  "answered-marked": "ps-pal-ans-marked",
  marked: "ps-pal-marked",
  "not-answered": "ps-pal-not-answered",
  "not-visited": "ps-pal-not-visited",
};
const STATUS_LABEL: Record<string, string> = {
  answered: "answered",
  "answered-marked": "answered and marked for review",
  marked: "marked for review",
  "not-answered": "not answered",
  "not-visited": "not visited",
};

function Legend({ counts, lang }: { counts: Record<string, number>; lang: Lang }) {
  const items: Array<[string, string, string]> = [
    ["answered", "उत्तर दिया", "Answered"],
    ["not-answered", "उत्तर नहीं दिया", "Not Answered"],
    ["not-visited", "नहीं देखा", "Not Visited"],
    ["marked", "रिव्यू के लिए चिह्नित", "Marked for Review"],
    ["answered-marked", "उत्तर दिया व चिह्नित (मूल्यांकन होगा)", "Answered & Marked for Review (will be evaluated)"],
  ];
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-2 px-4 pt-3 text-[11px] leading-tight">
      {items.map(([k, hi, en]) => (
        <li key={k} className={`flex items-center gap-1.5 ${k === "answered-marked" ? "col-span-2" : ""}`}>
          <span className={`ps-pal ps-pal-sm ${PALETTE_CLASS[k]}`}>
            {counts[k] ?? 0}
            {k === "answered-marked" ? <span className="ps-pal-tick" aria-hidden>✓</span> : null}
          </span>
          <span>{lang === "hi" ? hi : en}</span>
        </li>
      ))}
    </ul>
  );
}

function Stat({ k, v, tone }: { k: string; v: number; tone?: string }) {
  return (
    <div className="rounded-xl bg-[var(--t-panel-2)] px-3 py-2">
      <dt className="text-[11px] text-[var(--t-muted)]">{k}</dt>
      <dd className={`text-xl font-bold tabular-nums ${tone ?? ""}`}>{v}</dd>
    </div>
  );
}

function Intro({
  mock,
  papers,
  questions,
  lang,
  resume,
  calculatorAllowed,
  onStart,
  onExit,
}: {
  mock: TestMock;
  papers: TestPaper[];
  questions: number;
  lang: Lang;
  resume: Progress | null;
  calculatorAllowed: boolean;
  onStart: (resume: boolean) => void;
  onExit: () => void;
}) {
  const maxMarks = mock.sections.reduce((n, s) => n + s.count * s.marks, 0);
  const negative = mock.sections.some((s) => s.negative > 0);
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--t-accent)]">निर्देश · Instructions</p>
        <h1 className="mt-1 text-2xl font-bold leading-tight">{lang === "hi" ? mock.titleHi : mock.title}</h1>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[var(--t-panel-2)] p-3">
            <p className="text-xl font-bold">{questions}</p>
            <p className="text-[11px] text-[var(--t-muted)]">प्रश्न · Questions</p>
          </div>
          <div className="rounded-xl bg-[var(--t-panel-2)] p-3">
            <p className="text-xl font-bold">{fmtMarks(maxMarks)}</p>
            <p className="text-[11px] text-[var(--t-muted)]">अंक · Marks</p>
          </div>
          <div className="rounded-xl bg-[var(--t-panel-2)] p-3">
            <p className="text-xl font-bold">{Math.round(mock.durationSec / 60)}m</p>
            <p className="text-[11px] text-[var(--t-muted)]">समय · Time</p>
          </div>
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--t-border)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--t-panel-2)] text-[11px] uppercase text-[var(--t-muted)]">
              <tr>
                <th className="px-3 py-2">खंड · Section</th>
                <th className="px-2 py-2 text-right">Q</th>
                <th className="px-2 py-2 text-right">+/−</th>
              </tr>
            </thead>
            <tbody>
              {mock.sections.map((s) => (
                <tr key={s.id} className="border-t border-[var(--t-border)]">
                  <td className="px-3 py-2">
                    {lang === "hi" ? s.nameHi : s.name}
                    {s.qualifying ? <span className="ml-1 text-[11px] text-amber-400">(qualifying)</span> : null}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{s.count}</td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    +{fmtMarks(s.marks)}/−{fmtMarks(s.negative)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-[var(--t-muted)]">
          {papers.length > 1 ? (
            <li>
              हर पेपर/सेक्शन का समय अलग है ({papers.map((p) => `${Math.round(p.timeSec / 60)}m`).join(" + ")}); समय खत्म होते ही अगला शुरू होगा और पिछला बंद। Each paper is separately
              timed and locks when you move on.
            </li>
          ) : (
            <li>समय खत्म होते ही टेस्ट अपने आप जमा हो जाएगा। The test auto-submits when time runs out.</li>
          )}
          <li>{negative ? "गलत उत्तर पर नेगेटिव मार्किंग है — अंदाज़ा सोच-समझकर लगाएँ।" : "इस टेस्ट में नेगेटिव मार्किंग नहीं है।"}</li>
          <li>हर प्रश्न पर हिंदी/English बदल सकते हैं; ऊपर ☀︎/☾ से लाइट/डार्क थीम। Switch language per question and theme from the top bar.</li>
          <li>प्रगति इसी डिवाइस पर सेव होती रहती है — पेज बंद हो जाए या नेट चला जाए तो दोबारा खोलकर वहीं से जारी रखें। Progress autosaves on this device; reopen to resume.</li>
          <li>
            ✎ रफ़ शीट हर प्रश्न पर उपलब्ध है (उँगली से लिखें)।{" "}
            {calculatorAllowed
              ? "इस परीक्षा में ऑन-स्क्रीन कैलकुलेटर मिलता है, इसलिए यहाँ भी है।"
              : "असली परीक्षा की तरह कैलकुलेटर नहीं है।"}{" "}
            Rough sheet on every question; {calculatorAllowed ? "the on-screen calculator is on, as in the real exam." : "no calculator, as in the real exam."}
          </li>
          <li>प्रश्न में गलती दिखे तो ⚑ Report दबाएँ। Spot a broken question? Tap Report.</li>
          <li>“AI · PYQ pattern” प्रश्न AI द्वारा बने हैं, असली पिछले वर्ष के प्रश्न नहीं। Only “PYQ ####” labels are real past-paper questions.</li>
        </ul>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {resume ? (
            <button type="button" onClick={() => onStart(true)} className="flex-1 rounded-xl bg-[var(--t-accent)] px-4 py-3.5 font-bold text-[var(--t-accent-ink)]">
              जारी रखें · Resume
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onStart(false)}
            className={`flex-1 rounded-xl px-4 py-3.5 font-bold ${resume ? "border border-[var(--t-border)]" : "bg-[var(--t-accent)] text-[var(--t-accent-ink)]"}`}
          >
            {resume ? "नए सिरे से शुरू करें · Start over" : "टेस्ट शुरू करें · Start test"}
          </button>
          <button type="button" onClick={onExit} className="rounded-xl border border-[var(--t-border)] px-4 py-3.5 text-sm font-semibold">
            वापस · Back
          </button>
        </div>
      </div>
    </div>
  );
}
