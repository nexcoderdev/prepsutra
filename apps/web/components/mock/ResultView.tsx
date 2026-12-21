import type { getAttemptResult } from "@tk/db";
import Link from "next/link";
import { getExam, idealSecondsPerQuestion, mathToPlain, topicLabel, type AttemptAnalysis, type MockSectionInfo, type QuestionOutcome } from "@tk/db";
import { HistorySync } from "./HistorySync";
import { ShareButton } from "./ShareButton";
import { SolutionsList, type SolutionItem } from "./Solutions";
import { StartMockButton } from "./StartMockButton";
import { fmtDur, fmtMarks } from "./labels";
import { DifficultyColumns, OutcomeBar, ScoreRing, SectionBars, TimeStrip, type SectionRow } from "./ResultCharts";
import { RetryWrongButton } from "./RetryWrongButton";


export type ResultData = NonNullable<Awaited<ReturnType<typeof getAttemptResult>>>;

/** The whole result + analysis + solutions screen for one attempt (server component). */
export function ResultView({ data }: { data: ResultData }) {
  const { attempt, mock, questions, totalAttempts, percentile, rank } = data;
  const exam = getExam(mock.examSlug);
  const analysis = attempt.analysis as unknown as Omit<AttemptAnalysis, "outcomes">;
  const outcomes = attempt.answers as unknown as QuestionOutcome[];
  const sections = mock.sections as unknown as MockSectionInfo[];
  const secById = new Map(sections.map((s) => [s.id, s]));
  const byQ = new Map(outcomes.map((o) => [o.qid, o]));
  const fallbackIdeal = Math.max(15, Math.round(mock.durationSec / Math.max(1, mock.questionIds.length)));

  const items: SolutionItem[] = questions.map((q, i) => {
    const o = byQ.get(q.id);
    const sec = secById.get(o?.sectionId ?? "") ?? sections[0]!;
    const t = topicLabel(q.subject, q.topic);
    const realSection = exam?.sections.find((s) => s.id === sec.id);
    const ideal = q.idealTimeSec ?? (exam && realSection ? idealSecondsPerQuestion(exam, realSection.id) : fallbackIdeal);
    return {
      id: q.id,
      n: i + 1,
      sectionName: sec.name,
      sectionNameHi: sec.nameHi,
      topicEn: t.en,
      topicHi: t.hi,
      subtopic: q.subtopic,
      questionEn: q.questionEn,
      questionHi: q.questionHi,
      optionsEn: q.optionsEn,
      optionsHi: q.optionsHi,
      stemSvg: q.stemSvg,
      optionSvgs: q.optionSvgs,
      answerIndex: q.answerIndex,
      choice: o?.choice ?? null,
      status: o?.status ?? "skipped",
      marked: Boolean(o?.marked),
      explanationEn: q.explanationEn,
      explanationHi: q.explanationHi,
      conceptEn: q.conceptEn,
      conceptHi: q.conceptHi,
      shortcutEn: q.shortcutEn,
      shortcutHi: q.shortcutHi,
      wrongReasonsEn: q.wrongReasonsEn,
      wrongReasonsHi: q.wrongReasonsHi,
      difficulty: q.difficulty,
      source: q.source,
      pyqStyle: q.pyqStyle,
      year: q.year,
      shift: q.shift,
      sourceRef: q.sourceRef,
      verified: q.verified,
      timeSec: o ? o.timeSec : null,
      avgTimeSec: q.timedCount ? Math.round(q.totalTimeSec / q.timedCount) : null,
      idealTimeSec: ideal,
      pctCorrect: q.attemptCount ? Math.round((q.correctCount / q.attemptCount) * 100) : null,
      attemptsN: q.attemptCount,
    };
  });

  const pct = analysis.maxScore ? (Math.max(0, attempt.score) / analysis.maxScore) * 100 : 0;
  const idealTotal = items.reduce((n, i) => n + i.idealTimeSec, 0);
  const slowest = [...items].filter((i) => i.timeSec).sort((a, b) => (b.timeSec ?? 0) - (a.timeSec ?? 0)).slice(0, 5);
  const attemptedTopics = analysis.topics.filter((t) => t.correct + t.wrong > 0);
  const weak = attemptedTopics.filter((t) => t.accuracy < 60).slice(0, 5);
  const strong = [...attemptedTopics].filter((t) => t.accuracy >= 70).sort((a, b) => b.accuracy - a.accuracy || b.total - a.total).slice(0, 5);
  const untouched = analysis.topics.filter((t) => t.correct + t.wrong === 0).slice(0, 4);
  const nextType = mock.type === "SECTIONAL" ? "SECTIONAL" : mock.type === "TOPIC" ? "TOPIC" : "AI_MIX";
  const secIdeal = new Map<string, number>();
  items.forEach((it) => {
    const sid = byQ.get(it.id)?.sectionId ?? "";
    secIdeal.set(sid, (secIdeal.get(sid) ?? 0) + it.idealTimeSec);
  });
  const sectionRows: SectionRow[] = analysis.sections.map((s) => ({
    id: s.id,
    name: s.name,
    nameHi: s.nameHi,
    score: s.score,
    maxScore: s.maxScore,
    correct: s.correct,
    wrong: s.wrong,
    skipped: s.skipped,
    accuracy: s.accuracy,
    timeSec: s.timeSec,
    idealSec: secIdeal.get(s.id) ?? 0,
    qualifying: s.qualifying,
  }));
  const diffRows = (["EASY", "MEDIUM", "HARD"] as const).map((d, i) => {
    const list = items.filter((x) => x.difficulty === d);
    return { label: ["Easy", "Medium", "Hard"][i]!, correct: list.filter((x) => x.status === "correct").length, total: list.length };
  });
  const verdict =
    pct >= 75 ? ["शानदार! 🔥", "Excellent — keep the streak going"] : pct >= 50 ? ["अच्छा प्रयास 👍", "Good — fix the weak topics below"] : ["अभ्यास जारी रखें 💪", "Keep going — start with the weak topics"];
  const avgPerQ = attempt.timeTakenSec / Math.max(1, items.length);

  return (
    <div className="space-y-8 overflow-x-hidden">
      <HistorySync
        owner={attempt.anonId}
        entry={{
          attemptId: attempt.id,
          mockId: mock.id,
          examSlug: mock.examSlug,
          title: mock.title,
          titleHi: mock.titleHi,
          type: mock.type,
          score: attempt.score,
          maxScore: attempt.maxScore,
          accuracy: analysis.accuracy,
          correct: attempt.correct,
          wrong: attempt.wrong,
          skipped: attempt.skipped,
          timeTakenSec: attempt.timeTakenSec,
          at: attempt.createdAt.toISOString(),
          topics: analysis.topics.map((t) => ({ ...t, labelEn: topicLabel(t.subject, t.topic).en, labelHi: topicLabel(t.subject, t.topic).hi })),
        }}
      />
      <nav className="text-xs text-slate-500 print:hidden" aria-label="Breadcrumb">
        <Link href="/mock" className="hover:text-neon">
          Mock Tests
        </Link>
        {exam ? (
          <>
            {" "}
            /{" "}
            <Link href={`/mock/${exam.slug}`} className="hover:text-neon">
              {exam.short}
            </Link>
          </>
        ) : null}{" "}
        / <span className="text-slate-300">Result</span>
      </nav>

      <section className="glass relative overflow-hidden p-5 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-neon-2/20 blur-3xl" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neon">परिणाम · Result</p>
        <p className="mt-1 break-words text-sm text-slate-300">{mock.titleHi}</p>
        <div className="mt-4 flex items-center gap-4 sm:gap-8">
          <ScoreRing pct={pct} label="Score" sub="score" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-4xl font-bold leading-none text-white tabular-nums sm:text-5xl">
              {fmtMarks(attempt.score)}
              <span className="text-lg font-medium text-slate-400"> / {fmtMarks(analysis.maxScore)}</span>
            </p>
            <p className="mt-2 text-sm font-semibold text-white">{verdict[0]}</p>
            <p className="text-xs text-slate-400">{verdict[1]}</p>
            <div className="mt-3">
              <OutcomeBar correct={attempt.correct} wrong={attempt.wrong} skipped={attempt.skipped} />
            </div>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-neon/25 bg-neon/[0.06] px-3 py-2.5">
            <dt className="text-[11px] text-slate-400">रैंक · Rank</dt>
            <dd className="font-display text-xl font-bold tabular-nums text-white">
              #{rank}
              <span className="text-xs font-medium text-slate-400"> / {totalAttempts}</span>
            </dd>
            <dd className="text-[11px] text-neon">{percentile !== null ? `${percentile} percentile` : "पहले आप · first attempt"}</dd>
          </div>
          <div className="rounded-xl bg-white/[0.04] px-3 py-2.5">
            <dt className="text-[11px] text-slate-400">सटीकता · Accuracy</dt>
            <dd className="font-display text-xl font-bold tabular-nums text-white">{analysis.accuracy}%</dd>
            <dd className="text-[11px] text-slate-500">
              {analysis.attempted} attempted · −{fmtMarks(analysis.negativeMarks)} neg.
            </dd>
          </div>
          <div className="rounded-xl bg-white/[0.04] px-3 py-2.5">
            <dt className="text-[11px] text-slate-400">समय · Time</dt>
            <dd className="font-display text-xl font-bold tabular-nums text-white">{fmtDur(attempt.timeTakenSec)}</dd>
            <dd className="text-[11px] text-slate-500">of {fmtDur(mock.durationSec)}</dd>
          </div>
          <div className="rounded-xl bg-white/[0.04] px-3 py-2.5">
            <dt className="text-[11px] text-slate-400">प्रति प्रश्न · Per Q</dt>
            <dd className="font-display text-xl font-bold tabular-nums text-white">{fmtDur(avgPerQ)}</dd>
            <dd className="text-[11px] text-slate-500">ideal ≈ {fmtDur(idealTotal / Math.max(1, items.length))}</dd>
          </div>
        </dl>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
          <span className="rounded-lg bg-emerald-400/10 py-1.5 font-semibold text-emerald-300">✓ {attempt.correct} सही</span>
          <span className="rounded-lg bg-rose-400/10 py-1.5 font-semibold text-rose-300">✗ {attempt.wrong} गलत</span>
          <span className="rounded-lg bg-white/[0.05] py-1.5 font-semibold text-slate-300">– {attempt.skipped} छोड़े</span>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap print:hidden">
          {exam ? (
            <StartMockButton
              exam={exam.slug}
              type={nextType}
              section={nextType === "SECTIONAL" ? sections[0]?.id : undefined}
              topics={nextType === "TOPIC" ? (mock.topic ?? "").split(",").filter(Boolean) : undefined}
              count={nextType === "TOPIC" ? mock.questionIds.length : undefined}
              label="अगला मॉक · Next mock"
              sublabel="नया, बिना दोहराव"
              className="w-full sm:w-auto"
            />
          ) : (
            <Link href="/mock" className="btn-primary">
              और मॉक · More mocks
            </Link>
          )}
          <RetryWrongButton attemptId={attempt.id} wrong={attempt.wrong} skipped={attempt.skipped} />
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <ShareButton path={`/mock/m/${mock.id}`} title={mock.title} />
            <Link href={`/mock/m/${mock.id}`} prefetch={false} className="btn-ghost">
              दोबारा दें · Retake
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="sec-h">
        <h2 id="sec-h" className="section-title">
          सेक्शन-वार <span className="text-base font-normal text-slate-400">· Section-wise</span>
        </h2>
        <div className="mt-4">
          <SectionBars rows={sectionRows} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">समय प्रति प्रश्न · Time per question</h2>
          <p className="mt-1 text-xs text-slate-400">हरा = सही, लाल = गलत, धूसर = छोड़ा · green correct, red wrong, grey skipped</p>
          <div className="mt-3">
            <TimeStrip items={items.map((it) => ({ n: it.n, timeSec: it.timeSec ?? 0, idealSec: it.idealTimeSec, status: it.status }))} />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">सबसे ज़्यादा समय · Slowest</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {slowest.map((sl) => (
              <li key={sl.id}>
                <a href={`#q-${sl.n}`} className="flex items-center gap-2 hover:text-neon">
                  <span className="w-9 shrink-0 text-xs text-slate-500">Q{sl.n}</span>
                  <span className="min-w-0 flex-1 truncate">{mathToPlain(sl.questionHi)}</span>
                  <span className={`shrink-0 tabular-nums ${sl.timeSec! > sl.idealTimeSec * 1.5 ? "text-amber-300" : "text-slate-300"}`}>
                    {fmtDur(sl.timeSec!)} <span className="text-xs text-slate-500">/ {fmtDur(sl.idealTimeSec)}</span>
                  </span>
                </a>
              </li>
            ))}
            {slowest.length === 0 ? <li className="text-slate-500">—</li> : null}
          </ul>
        </div>
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">कठिनाई-वार सटीकता · By difficulty</h2>
          <div className="mt-3 flex justify-center">
            <DifficultyColumns rows={diffRows} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">
            कमज़ोर टॉपिक <span className="text-sm font-normal text-slate-400">· Weaknesses</span>
          </h2>
          <TopicList list={weak} tone="weak" empty="कोई कमज़ोर टॉपिक नहीं 🎉 · No weak topic" />
          {exam && weak.length ? (
            <div className="mt-4 print:hidden">
              <StartMockButton
                exam={exam.slug}
                type="TOPIC"
                topics={weak.map((t) => `${t.subject}:${t.topic}`)}
                count={15}
                label="कमज़ोर टॉपिक्स का अभ्यास"
                sublabel="Practise weak topics · 15 Q"
                variant="ghost"
                className="w-full"
              />
            </div>
          ) : null}
        </div>
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">
            मज़बूत टॉपिक <span className="text-sm font-normal text-slate-400">· Strengths</span>
          </h2>
          <TopicList list={strong} tone="strong" empty="अभी पर्याप्त डेटा नहीं · Not enough answers yet" />
          {untouched.length ? (
            <p className="mt-3 text-xs text-slate-400">
              छोड़े गए टॉपिक · Not attempted: {untouched.map((t) => topicLabel(t.subject, t.topic).hi).join(", ")}
            </p>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="sol-h">
        <h2 id="sol-h" className="section-title">
          हर प्रश्न का हल <span className="text-base font-normal text-slate-400">· Full solutions</span>
        </h2>
        <div className="mt-2">
          <SolutionsList items={items} />
        </div>
      </section>
    </div>
  );
}

function TopicList({ list, tone, empty }: { list: Array<{ subject: string; topic: string; correct: number; wrong: number; total: number; accuracy: number }>; tone: "weak" | "strong"; empty: string }) {
  if (list.length === 0) return <p className="mt-3 text-sm text-slate-400">{empty}</p>;
  return (
    <ul className="mt-3 space-y-2.5">
      {list.map((t) => {
        const l = topicLabel(t.subject, t.topic);
        const colour = tone === "strong" ? "#34d399" : t.accuracy >= 40 ? "#fbbf24" : "#fb7185";
        return (
          <li key={`${t.subject}:${t.topic}`} className="text-sm">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate">
                {l.hi} <span className="text-xs text-slate-500">· {l.en}</span>
              </span>
              <span className="text-xs tabular-nums text-slate-400">
                {t.correct}/{t.total}
              </span>
              <span className="w-11 text-right font-semibold tabular-nums" style={{ color: colour }}>
                {t.accuracy}%
              </span>
            </div>
            <svg viewBox="0 0 100 2" preserveAspectRatio="none" className="mt-1 h-1 w-full" aria-hidden>
              <rect width="100" height="2" fill="rgba(255,255,255,0.07)" />
              <rect width={t.accuracy} height="2" fill={colour} />
            </svg>
          </li>
        );
      })}
    </ul>
  );
}
