"use client";

import { useEffect, useMemo, useState } from "react";
import { getLang, isBookmarked, setLang as persistLang, toggleBookmark, type Lang } from "@/lib/store";
import { DIFF_LABEL, OPTION_LETTERS, TONE_CLASS, fmtDur, sourceBadge, type SourceT } from "./labels";
import { MathText } from "./MathText";
import { Figure } from "./Figure";
import { ReportButton } from "./ReportButton";

export interface SolutionItem {
  id: string;
  n: number;
  sectionName: string;
  sectionNameHi: string;
  topicEn: string;
  topicHi: string;
  subtopic: string | null;
  questionEn: string;
  questionHi: string;
  optionsEn: string[];
  optionsHi: string[];
  stemSvg?: string | null;
  optionSvgs?: string[];
  answerIndex: number;
  choice: number | null;
  status: "correct" | "wrong" | "skipped" | "review";
  marked: boolean;
  explanationEn: string;
  explanationHi: string;
  conceptEn: string | null;
  conceptHi: string | null;
  shortcutEn: string | null;
  shortcutHi: string | null;
  wrongReasonsEn: string[];
  wrongReasonsHi: string[];
  difficulty: string;
  source: SourceT;
  pyqStyle: boolean;
  year: number | null;
  shift: string | null;
  sourceRef: string | null;
  verified: boolean;
  timeSec: number | null;
  avgTimeSec: number | null;
  idealTimeSec: number;
  pctCorrect: number | null;
  attemptsN: number;
}

const STATUS: Record<SolutionItem["status"], { hi: string; en: string; cls: string }> = {
  correct: { hi: "सही", en: "Correct", cls: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40" },
  wrong: { hi: "गलत", en: "Wrong", cls: "bg-rose-400/15 text-rose-300 ring-rose-400/40" },
  skipped: { hi: "छोड़ा", en: "Skipped", cls: "bg-slate-400/15 text-slate-300 ring-slate-400/30" },
  review: { hi: "अभ्यास", en: "Practice", cls: "bg-sky-400/15 text-sky-300 ring-sky-400/30" },
};

function isHttp(s: string | null): s is string {
  return Boolean(s && /^https?:\/\//.test(s));
}

export function SolutionCard({ item, lang: langProp, onLang }: { item: SolutionItem; lang?: Lang; onLang?: (l: Lang) => void }) {
  const [own, setOwn] = useState<Lang | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(isBookmarked(item.id)), [item.id]);
  const lang = own ?? langProp ?? "hi";
  const hi = lang === "hi";
  const opts = hi ? item.optionsHi : item.optionsEn;
  const figOpts = Boolean(item.optionSvgs && item.optionSvgs.length === 4 && item.optionSvgs.every(Boolean));
  const reasons = hi ? item.wrongReasonsHi : item.wrongReasonsEn;
  const badge = sourceBadge(item);
  const st = STATUS[item.status];
  const slow = item.timeSec !== null && item.timeSec > item.idealTimeSec * 1.5;

  return (
    <article className="glass ps-sol overflow-hidden p-4 sm:p-5" id={`q-${item.n}`}>
      <header className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-md bg-white/10 px-2 py-0.5 font-bold text-white">Q{item.n}</span>
        <span className={`badge ring-1 ${st.cls}`}>
          {st.hi} · {st.en}
        </span>
        {item.marked ? <span className="badge bg-violet-400/15 text-violet-300 ring-1 ring-violet-400/30">Marked</span> : null}
        <span className={`badge ${TONE_CLASS[badge.tone]}`}>{hi ? badge.textHi : badge.text}</span>
        <span className={DIFF_LABEL[item.difficulty]?.cls}>{hi ? DIFF_LABEL[item.difficulty]?.hi : DIFF_LABEL[item.difficulty]?.en}</span>
        <span className="text-slate-400">
          {hi ? item.sectionNameHi : item.sectionName} · {hi ? item.topicHi : item.topicEn}
          {item.subtopic ? ` › ${item.subtopic}` : ""}
        </span>
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={() => {
              const l: Lang = hi ? "en" : "hi";
              setOwn(l);
              onLang?.(l);
            }}
            className="rounded-md border border-white/15 px-2 py-0.5 font-semibold text-slate-200 hover:border-neon/60"
          >
            {hi ? "English" : "हिंदी"}
          </button>
          <button
            type="button"
            onClick={() => setSaved(toggleBookmark(item.id, item.questionEn))}
            className={`rounded-md border px-2 py-0.5 font-semibold ${saved ? "border-amber-300/60 text-amber-300" : "border-white/15 text-slate-200 hover:border-neon/60"}`}
            aria-pressed={saved}
          >
            {saved ? "★ Saved" : "☆ Bookmark"}
          </button>
        </span>
      </header>

      <MathText as="h3" text={hi ? item.questionHi : item.questionEn} lang={lang} className="mt-3 text-[17px] font-medium leading-relaxed text-white" />
      {item.stemSvg ? <div className="text-slate-100"><Figure svg={item.stemSvg} label={hi ? "प्रश्न आकृति" : "Question figure"} /></div> : null}

      <ol className={`mt-3 grid gap-2 ${figOpts ? "grid-cols-2" : ""}`}>
        {opts.map((o, i) => {
          const correct = i === item.answerIndex;
          const mine = i === item.choice;
          const fig = figOpts ? item.optionSvgs![i] : "";
          return (
            <li
              key={i}
              className={`rounded-xl border px-3 py-2.5 text-sm ${
                correct ? "border-emerald-400/60 bg-emerald-400/10" : mine ? "border-rose-400/60 bg-rose-400/10" : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <div className="flex items-start gap-2">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${correct ? "bg-emerald-400 text-ink-950" : mine ? "bg-rose-400 text-ink-950" : "bg-white/10"}`}>
                  {OPTION_LETTERS[i]}
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-slate-100" lang={lang}>
                  {fig ? <Figure svg={fig} label={o} variant="option" /> : <MathText text={o} />}
                  {correct ? <span className="ml-2 text-xs font-semibold text-emerald-300">✓ {hi ? "सही उत्तर" : "Correct answer"}</span> : null}
                  {mine && !correct ? <span className="ml-2 text-xs font-semibold text-rose-300">✗ {hi ? "आपका उत्तर" : "Your answer"}</span> : null}
                  {mine && correct ? <span className="ml-2 text-xs text-emerald-200">({hi ? "आपका उत्तर" : "your answer"})</span> : null}
                </span>
              </div>
              {!correct && reasons[i] ? (
                <p className="mt-1.5 pl-8 text-xs text-slate-400" lang={lang}>
                  <span className="font-semibold text-slate-300">{hi ? "क्यों गलत:" : "Why wrong:"}</span> <MathText text={reasons[i]} />
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <Metric k={hi ? "आपका समय" : "Your time"} v={item.timeSec === null ? "—" : fmtDur(item.timeSec)} warn={slow} />
        <Metric k={hi ? "औसत समय" : "Avg time"} v={item.avgTimeSec === null ? "—" : fmtDur(item.avgTimeSec)} />
        <Metric k={hi ? "आदर्श समय" : "Ideal time"} v={fmtDur(item.idealTimeSec)} />
        <Metric
          k={hi ? "सही करने वाले" : "Got it right"}
          v={item.pctCorrect === null ? (hi ? "पहले आप" : "be the first") : `${item.pctCorrect}%`}
          sub={item.attemptsN ? `${item.attemptsN} ${hi ? "प्रयास" : "attempts"}` : undefined}
        />
      </dl>

      <div className="mt-4 space-y-3 text-sm leading-relaxed" lang={lang}>
        <Block title={hi ? "हल · Solution" : "Solution"} body={hi ? item.explanationHi : item.explanationEn} tone="neon" />
        {(hi ? item.conceptHi : item.conceptEn) ? <Block title={hi ? "मूल अवधारणा · Concept" : "Concept"} body={(hi ? item.conceptHi : item.conceptEn)!} /> : null}
        {(hi ? item.shortcutHi : item.shortcutEn) ? <Block title={hi ? "शॉर्टकट / ट्रिक" : "Shortcut / trick"} body={(hi ? item.shortcutHi : item.shortcutEn)!} tone="amber" /> : null}
      </div>

      <footer className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {item.source === "PYQ" && item.sourceRef ? (
          <span>
            Source: {isHttp(item.sourceRef) ? <a className="text-neon hover:underline" href={item.sourceRef} target="_blank" rel="noopener noreferrer nofollow">{item.sourceRef}</a> : item.sourceRef}
          </span>
        ) : null}
        {item.source === "VIDEO_TOPIC" && isHttp(item.sourceRef) ? (
          <a className="text-neon hover:underline" href={item.sourceRef} target="_blank" rel="noopener noreferrer nofollow">
            {hi ? "जिस वीडियो से टॉपिक लिया" : "Topic from this video"} ↗
          </a>
        ) : null}
        {item.source === "GEN" ? (
          <span>{hi ? "प्रोग्राम से बना अभ्यास प्रश्न — उत्तर गणना से जाँचा गया, असली PYQ नहीं" : "Generated practice question — answer computed by the program, not a real past-paper question"}</span>
        ) : item.source !== "PYQ" ? (
          <span>{hi ? "AI/नमूना प्रश्न — असली PYQ नहीं" : "AI / sample question — not a real past-paper question"}</span>
        ) : null}
        {item.verified ? <span className="text-emerald-400/80">✓ {hi ? "समीक्षित" : "reviewed"}</span> : null}
        <span className="ml-auto print:hidden">
          <ReportButton qid={item.id} className="text-slate-300 hover:border-neon/50 hover:text-neon" />
        </span>
      </footer>
    </article>
  );
}

function Metric({ k, v, sub, warn }: { k: string; v: string; sub?: string; warn?: boolean }) {
  return (
    <div className="rounded-lg bg-white/[0.04] px-2.5 py-2">
      <dt className="text-slate-400">{k}</dt>
      <dd className={`text-sm font-bold tabular-nums ${warn ? "text-amber-300" : "text-white"}`}>{v}</dd>
      {sub ? <dd className="text-[10px] text-slate-500">{sub}</dd> : null}
    </div>
  );
}

function Block({ title, body, tone }: { title: string; body: string; tone?: "neon" | "amber" }) {
  const border = tone === "neon" ? "border-neon/40" : tone === "amber" ? "border-amber-300/40" : "border-white/15";
  return (
    <section className={`border-l-2 ${border} pl-3`}>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h4>
      <MathText as="div" text={body} className="mt-1 text-slate-200 [overflow-wrap:anywhere]" />
    </section>
  );
}

type Filter = "all" | "wrong" | "skipped" | "correct" | "marked" | "slow";

export function SolutionsList({ items }: { items: SolutionItem[] }) {
  const [lang, setLang] = useState<Lang>("hi");
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(30);
  const [printing, setPrinting] = useState(false);
  useEffect(() => setLang(getLang()), []);
  // "Print / PDF": render every solution of the current filter, then open the browser's print dialog.
  useEffect(() => {
    if (!printing) return;
    const t = setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 150);
    return () => clearTimeout(t);
  }, [printing]);
  useEffect(() => {
    const before = () => setLimit(Number.MAX_SAFE_INTEGER);
    window.addEventListener("beforeprint", before);
    return () => window.removeEventListener("beforeprint", before);
  }, []);
  const counts = useMemo(
    () => ({
      all: items.length,
      wrong: items.filter((i) => i.status === "wrong").length,
      skipped: items.filter((i) => i.status === "skipped").length,
      correct: items.filter((i) => i.status === "correct").length,
      marked: items.filter((i) => i.marked).length,
      slow: items.filter((i) => i.timeSec !== null && i.timeSec > i.idealTimeSec * 1.5).length,
    }),
    [items],
  );
  const shown = items.filter((i) =>
    filter === "all" ? true : filter === "marked" ? i.marked : filter === "slow" ? i.timeSec !== null && i.timeSec > i.idealTimeSec * 1.5 : i.status === filter,
  );
  const tabs: Array<[Filter, string]> = [
    ["all", "सभी · All"],
    ["wrong", "गलत · Wrong"],
    ["skipped", "छोड़े · Skipped"],
    ["correct", "सही · Correct"],
    ["marked", "रिव्यू · Marked"],
    ["slow", "धीमे · Slow"],
  ];
  return (
    <div>
      <div className="ps-scroll-x sticky top-[57px] z-10 -mx-4 flex items-center gap-2 overflow-x-auto bg-ink-950/90 px-4 py-2 backdrop-blur print:hidden">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" onClick={() => { setFilter(k); setLimit(30); }} className={`chip shrink-0 ${filter === k ? "chip-active" : ""}`} aria-pressed={filter === k}>
            {label} <span className="opacity-70">{counts[k]}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            const l: Lang = lang === "hi" ? "en" : "hi";
            setLang(l);
            persistLang(l);
          }}
          className="chip ml-auto shrink-0"
        >
          {lang === "hi" ? "EN" : "हिं"}
        </button>
        <button
          type="button"
          onClick={() => {
            setLimit(Number.MAX_SAFE_INTEGER);
            setPrinting(true);
          }}
          className="chip shrink-0"
          aria-label="Print solutions or save as PDF"
        >
          ⎙ PDF
        </button>
      </div>
      <div className="mt-3 space-y-3">
        {shown.slice(0, limit).map((it) => (
          <SolutionCard key={`${it.id}-${lang}`} item={it} lang={lang} />
        ))}
        {shown.length === 0 ? <p className="glass p-6 text-center text-slate-400">इस फ़िल्टर में कोई प्रश्न नहीं · Nothing here.</p> : null}
        {shown.length > limit ? (
          <button type="button" onClick={() => setLimit((l) => l + 30)} className="btn-ghost w-full">
            और दिखाएँ · Show more ({shown.length - limit})
          </button>
        ) : null}
      </div>
    </div>
  );
}
