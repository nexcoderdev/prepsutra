"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addHistory,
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
import { DIFF_LABEL, OPTION_LETTERS, TONE_CLASS, fmtClock, fmtMarks, sourceBadge, type SourceT } from "./labels";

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

export function TestRunner({ mock, questions, examName, examNameHi, topupExam }: { mock: TestMock; questions: TestQuestion[]; examName: string; examNameHi: string; topupExam: string | null }) {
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
  const [lang, setLangState] = useState<Lang>("hi");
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
  const timeMs = useRef<Record<string, number>>({});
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
      const elapsed = (Date.now() - resume.savedAt) / 1000;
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
    setQLang({});
  };

  const qText = curLang === "hi" ? q.questionHi : q.questionEn;
  const opts = curLang === "hi" ? q.optionsHi : q.optionsEn;
  const badge = sourceBadge(q);
  const lowTime = remaining < 60;
  const sectionTabs = mock.sections.filter((s) => papers[paper]!.sectionIds.includes(s.id));
  const firstOfSection = (sid: string) => paperIdx.find((i) => sectionOf[i]!.id === sid);

  // ---- render -----------------------------------------------------------
  return (
    <div className="ps-test fixed inset-0 z-50 flex flex-col overflow-hidden" data-theme={theme}>
      {/* Top bar */}
      <div className="flex items-center gap-2 border-b border-[var(--t-border)] bg-[var(--t-panel)] px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{lang === "hi" ? mock.titleHi : mock.title}</p>
          <p className="truncate text-[11px] text-[var(--t-muted)]">
            {lang === "hi" ? examNameHi : examName}
            {multiPaper && phase === "test" ? ` · ${lang === "hi" ? papers[paper]!.nameHi : papers[paper]!.name}` : ""}
          </p>
        </div>
        {phase === "test" ? (
          <span
            className={`rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular-nums ${lowTime ? "animate-pulse bg-rose-500/20 text-rose-400" : "bg-[var(--t-panel-2)]"}`}
            role="timer"
            aria-label="Time left"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="-mt-0.5 mr-1 inline h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2.5 2.5M9 2h6" />
            </svg>
            {fmtClock(remaining)}
          </span>
        ) : null}
        <button type="button" onClick={flipLang} className="rounded-lg border border-[var(--t-border)] px-2 py-1 text-xs font-semibold" aria-label="Switch language for all questions">
          {lang === "hi" ? "हिं → EN" : "EN → हिं"}
        </button>
        <button type="button" onClick={flipTheme} className="rounded-lg border border-[var(--t-border)] px-2 py-1 text-xs" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
          {theme === "dark" ? "☀︎" : "☾"}
        </button>
        {phase === "test" ? (
          <button type="button" onClick={() => setPaletteOpen(true)} className="rounded-lg border border-[var(--t-border)] px-2 py-1 text-xs font-semibold lg:hidden" aria-label="Open question palette">
            ▦ {totalAnswered}/{questions.length}
          </button>
        ) : null}
      </div>

      {phase === "intro" ? (
        <Intro
          mock={mock}
          papers={papers}
          questions={questions.length}
          lang={lang}
          resume={resume}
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
              <p className="mt-2 text-sm text-[var(--t-muted)]">{error}. आपके उत्तर इस डिवाइस पर सुरक्षित हैं। Your answers are saved on this device.</p>
              <button type="button" onClick={() => void submit()} className="mt-4 rounded-xl bg-[var(--t-accent)] px-5 py-3 font-semibold text-[var(--t-accent-ink)]">
                फिर से जमा करें · Retry submit
              </button>
            </div>
          )}
        </div>
      ) : null}

      {phase === "test" ? (
        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Section tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-[var(--t-border)] px-2 py-1.5" role="tablist" aria-label="Sections">
              {sectionTabs.map((s) => {
                const activeTab = s.id === sec.id;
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
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${activeTab ? "bg-[var(--t-accent)] text-[var(--t-accent-ink)]" : "bg-[var(--t-panel-2)] text-[var(--t-muted)]"}`}
                  >
                    {lang === "hi" ? s.nameHi : s.name}
                  </button>
                );
              })}
            </div>

            {/* Question */}
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-28 pt-3 sm:px-6">
              <div className="mx-auto max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--t-muted)]">
                  <span className="rounded-md bg-[var(--t-panel-2)] px-2 py-0.5 font-bold text-[var(--t-text)]">
                    Q {posInPaper + 1}/{paperIdx.length}
                  </span>
                  <span>
                    +{fmtMarks(sec.marks)} / −{fmtMarks(sec.negative)}
                  </span>
                  <span className={DIFF_LABEL[q.difficulty]?.cls}>{lang === "hi" ? DIFF_LABEL[q.difficulty]?.hi : DIFF_LABEL[q.difficulty]?.en}</span>
                  <span className={`badge ${TONE_CLASS[badge.tone]}`}>{lang === "hi" ? badge.textHi : badge.text}</span>
                  <button
                    type="button"
                    onClick={() => setQLang((m) => ({ ...m, [q.id]: curLang === "hi" ? "en" : "hi" }))}
                    className="ml-auto rounded-md border border-[var(--t-border)] px-2 py-0.5 font-semibold text-[var(--t-text)]"
                    aria-label="Switch language for this question"
                  >
                    {curLang === "hi" ? "View in English" : "हिंदी में देखें"}
                  </button>
                </div>
                <h2 className="mt-3 whitespace-pre-line text-[17px] font-medium leading-relaxed sm:text-lg" lang={curLang}>
                  {qText}
                </h2>
                <div className="mt-4 grid gap-2.5" role="radiogroup" aria-label="Options">
                  {opts.map((o, i) => {
                    const sel = answers[q.id] === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={sel}
                        onClick={() => choose(i)}
                        className={`flex min-h-[52px] items-start gap-3 rounded-xl border px-3 py-3 text-left text-[15px] transition ${
                          sel ? "border-[var(--t-accent)] bg-[var(--t-opt-sel)]" : "border-[var(--t-border)] bg-[var(--t-opt)] hover:border-[var(--t-accent)]"
                        }`}
                        lang={curLang}
                      >
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-bold ${
                            sel ? "border-[var(--t-accent)] bg-[var(--t-accent)] text-[var(--t-accent-ink)]" : "border-[var(--t-border)]"
                          }`}
                        >
                          {OPTION_LETTERS[i]}
                        </span>
                        <span className="pt-0.5">{o}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-6 hidden text-[11px] text-[var(--t-muted)] lg:block">Keys: 1–4 / A–D choose · ← → navigate · M mark for review</p>
              </div>
            </div>

            {/* Bottom actions */}
            <div className="absolute inset-x-0 bottom-0 border-t border-[var(--t-border)] bg-[var(--t-solid)] px-2 py-2 lg:right-72">
              <div className="mx-auto flex max-w-3xl items-center gap-1.5">
                <button type="button" onClick={prev} disabled={posInPaper <= 0} className="rounded-xl border border-[var(--t-border)] px-3 py-3 text-sm font-semibold disabled:opacity-40" aria-label="Previous">
                  ‹
                </button>
                <button type="button" onClick={clear} className="rounded-xl border border-[var(--t-border)] px-3 py-3 text-xs font-semibold sm:text-sm">
                  साफ़ करें<span className="hidden sm:inline"> · Clear</span>
                </button>
                <button
                  type="button"
                  onClick={markAndNext}
                  className={`flex-1 rounded-xl border px-2 py-3 text-xs font-semibold sm:text-sm ${marked.has(q.id) ? "border-violet-400 bg-violet-500/20 text-violet-300" : "border-[var(--t-border)]"}`}
                >
                  रिव्यू + आगे<span className="hidden sm:inline"> · Mark &amp; Next</span>
                </button>
                {posInPaper < paperIdx.length - 1 ? (
                  <button type="button" onClick={next} className="flex-1 rounded-xl bg-[var(--t-accent)] px-2 py-3 text-xs font-bold text-[var(--t-accent-ink)] sm:text-sm">
                    सेव + आगे<span className="hidden sm:inline"> · Save &amp; Next</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirm(paper < papers.length - 1 ? "paper" : "submit")}
                    className="flex-1 rounded-xl bg-emerald-500 px-2 py-3 text-xs font-bold text-white sm:text-sm"
                  >
                    {paper < papers.length - 1 ? "अगला पेपर · Next paper" : "जमा करें · Submit"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Palette: sidebar on desktop, bottom sheet on mobile */}
          <aside
            className={`${paletteOpen ? "fixed inset-x-0 bottom-0 z-50 max-h-[78vh] rounded-t-2xl" : "hidden"} flex-col border-l border-[var(--t-border)] bg-[var(--t-solid)] lg:static lg:flex lg:max-h-none lg:w-72 lg:rounded-none`}
            aria-label="Question palette"
          >
            <div className="flex items-center justify-between border-b border-[var(--t-border)] px-3 py-2">
              <p className="text-sm font-semibold">प्रश्न पैलेट · Palette</p>
              <button type="button" onClick={() => setPaletteOpen(false)} className="rounded-md px-2 py-1 text-sm lg:hidden" aria-label="Close palette">
                ✕
              </button>
            </div>
            <Legend counts={counts} />
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
              {sectionTabs.map((s) => {
                const list = paperIdx.filter((i) => sectionOf[i]!.id === s.id);
                return (
                  <div key={s.id} className="mt-3">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--t-muted)]">{lang === "hi" ? s.nameHi : s.name}</p>
                    <div className="grid grid-cols-6 gap-1.5">
                      {list.map((i) => {
                        const st = statusOf(questions[i]!.id);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => go(i)}
                            className={`relative h-9 rounded-lg text-xs font-bold ${PALETTE_CLASS[st]} ${i === idx ? "ring-2 ring-[var(--t-accent)] ring-offset-1 ring-offset-[var(--t-panel)]" : ""}`}
                            aria-label={`Question ${paperIdx.indexOf(i) + 1}: ${st}`}
                          >
                            {paperIdx.indexOf(i) + 1}
                            {st === "answered-marked" ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-[var(--t-border)] p-3">
              <button
                type="button"
                onClick={() => setConfirm(paper < papers.length - 1 ? "paper" : "submit")}
                className="w-full rounded-xl bg-emerald-500 px-3 py-3 text-sm font-bold text-white"
              >
                {paper < papers.length - 1 ? "यह पेपर जमा करें · Submit paper" : "टेस्ट जमा करें · Submit test"}
              </button>
            </div>
          </aside>
          {paletteOpen ? <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setPaletteOpen(false)} aria-hidden /> : null}
        </div>
      ) : null}

      {confirm ? (
        <div className="fixed inset-0 z-[60] grid place-items-end bg-black/60 p-3 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="confirm-h">
          <div className="w-full max-w-md rounded-2xl border border-[var(--t-border)] bg-[var(--t-solid)] p-5 text-[var(--t-text)]">
            <h3 id="confirm-h" className="text-lg font-bold">
              {confirm === "paper" ? "यह पेपर जमा करें? · Submit this paper?" : "टेस्ट जमा करें? · Submit the test?"}
            </h3>
            <p className="mt-1 text-sm text-[var(--t-muted)]">
              {confirm === "paper" ? "जमा करने के बाद इस पेपर पर वापस नहीं जा सकते। You cannot return to this paper." : "जमा करने के बाद उत्तर नहीं बदले जा सकते।"}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <Stat k="उत्तर दिए · Answered" v={counts.answered! + counts["answered-marked"]!} />
              <Stat k="रिव्यू · Marked" v={counts.marked! + counts["answered-marked"]!} />
              <Stat k="छोड़े · Not answered" v={counts["not-answered"]!} />
              <Stat k="नहीं देखे · Not visited" v={counts["not-visited"]!} />
            </dl>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirm(null)} className="flex-1 rounded-xl border border-[var(--t-border)] px-3 py-3 text-sm font-semibold">
                वापस · Back
              </button>
              <button
                type="button"
                onClick={() => (confirm === "paper" ? nextPaper() : void submit())}
                className="flex-1 rounded-xl bg-emerald-500 px-3 py-3 text-sm font-bold text-white"
              >
                हाँ, जमा करें · Yes, submit
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const PALETTE_CLASS: Record<string, string> = {
  answered: "bg-emerald-500 text-white",
  "answered-marked": "bg-violet-500 text-white",
  marked: "bg-violet-500/80 text-white",
  "not-answered": "bg-rose-500/85 text-white",
  "not-visited": "bg-[var(--t-panel-2)] text-[var(--t-muted)] border border-[var(--t-border)]",
};

function Legend({ counts }: { counts: Record<string, number> }) {
  const items: Array<[string, string, string]> = [
    ["answered", "उत्तर दिया", "Answered"],
    ["not-answered", "उत्तर नहीं", "Not answered"],
    ["marked", "रिव्यू", "Marked"],
    ["answered-marked", "उत्तर + रिव्यू", "Ans + marked"],
    ["not-visited", "नहीं देखा", "Not visited"],
  ];
  return (
    <ul className="grid grid-cols-2 gap-1.5 px-3 pt-3 text-[11px]">
      {items.map(([k, hi, en]) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className={`grid h-5 min-w-[20px] place-items-center rounded px-1 text-[10px] font-bold ${PALETTE_CLASS[k]}`}>{counts[k] ?? 0}</span>
          <span>
            {hi} <span className="text-[var(--t-muted)]">· {en}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Stat({ k, v }: { k: string; v: number }) {
  return (
    <div className="rounded-lg bg-[var(--t-panel-2)] px-3 py-2">
      <dt className="text-[11px] text-[var(--t-muted)]">{k}</dt>
      <dd className="text-lg font-bold tabular-nums">{v}</dd>
    </div>
  );
}

function Intro({
  mock,
  papers,
  questions,
  lang,
  resume,
  onStart,
  onExit,
}: {
  mock: TestMock;
  papers: TestPaper[];
  questions: number;
  lang: Lang;
  resume: Progress | null;
  onStart: (resume: boolean) => void;
  onExit: () => void;
}) {
  const maxMarks = mock.sections.reduce((n, s) => n + s.count * s.marks, 0);
  const negative = mock.sections.some((s) => s.negative > 0);
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">{lang === "hi" ? mock.titleHi : mock.title}</h1>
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
          <li>प्रगति इसी डिवाइस पर सेव होती रहती है — पेज बंद हो जाए तो दोबारा खोलकर जारी रखें। Progress is saved on this device.</li>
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
