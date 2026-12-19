import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAttemptResult, getExam, idealSecondsPerQuestion, topicLabel, type AttemptAnalysis, type MockSectionInfo, type QuestionOutcome } from "@tk/db";
import { HistorySync } from "@/components/mock/HistorySync";
import { ShareButton } from "@/components/mock/ShareButton";
import { SolutionsList, type SolutionItem } from "@/components/mock/Solutions";
import { StartMockButton } from "@/components/mock/StartMockButton";
import { fmtDur, fmtMarks } from "@/components/mock/labels";
import { safe } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Result & Solutions", robots: { index: false, follow: false } };

function Ring({ pct, label }: { pct: number; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, pct));
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28" role="img" aria-label={label}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="url(#g)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
      <defs>
        <linearGradient id="g" x1="0" x2="1">
          <stop offset="0" stopColor="#3cf0ff" />
          <stop offset="1" stopColor="#00b8ff" />
        </linearGradient>
      </defs>
      <text x="50" y="55" textAnchor="middle" className="fill-white font-display text-[18px] font-bold">
        {Math.round(v)}%
      </text>
    </svg>
  );
}

export default async function ResultPage({ params }: { params: { id: string } }) {
  if (!/^[a-z0-9]{8,40}$/i.test(params.id)) notFound();
  const data = await safe(() => getAttemptResult(params.id), null);
  if (!data) notFound();
  const { attempt, mock, questions, totalAttempts, percentile } = data;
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
  const weak = analysis.topics.filter((t) => t.correct + t.wrong > 0 && t.accuracy < 60).slice(0, 4);
  const nextType = mock.type === "SECTIONAL" ? "SECTIONAL" : mock.type === "TOPIC" ? "TOPIC" : "AI_MIX";

  return (
    <div className="space-y-8">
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
      <nav className="text-xs text-slate-500" aria-label="Breadcrumb">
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

      <section className="glass p-5 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Ring pct={pct} label={`Score ${Math.round(pct)} percent`} />
          <div className="flex-1">
            <p className="text-sm text-slate-400">{mock.titleHi}</p>
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              {fmtMarks(attempt.score)} <span className="text-lg text-slate-400">/ {fmtMarks(analysis.maxScore)}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              सटीकता · Accuracy <b className="text-neon">{analysis.accuracy}%</b> · नेगेटिव −{fmtMarks(analysis.negativeMarks)} · समय {fmtDur(attempt.timeTakenSec)} / {fmtDur(mock.durationSec)}
            </p>
            {percentile !== null ? (
              <p className="mt-1 text-sm text-slate-300">
                आप {totalAttempts} प्रयासों में <b className="text-neon">{percentile} percentile</b> पर हैं · Better than {percentile}% of attempts on this mock
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">इस मॉक के और प्रयास होने पर percentile दिखेगा। Share the mock to compare.</p>
            )}
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {[
            ["सही · Correct", attempt.correct, "text-emerald-300"],
            ["गलत · Wrong", attempt.wrong, "text-rose-300"],
            ["छोड़े · Skipped", attempt.skipped, "text-slate-300"],
            ["प्रयास · Attempted", analysis.attempted, "text-white"],
            ["आदर्श समय · Ideal", fmtDur(idealTotal), "text-white"],
          ].map(([k, v, cls]) => (
            <div key={String(k)} className="rounded-xl bg-white/[0.04] px-3 py-2.5">
              <dt className="text-[11px] text-slate-400">{k}</dt>
              <dd className={`font-display text-xl font-bold tabular-nums ${cls}`}>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          {exam ? (
            <StartMockButton
              exam={exam.slug}
              type={nextType}
              section={nextType === "SECTIONAL" ? sections[0]?.id : undefined}
              topics={nextType === "TOPIC" ? (mock.topic ?? "").split(",").filter(Boolean) : undefined}
              count={nextType === "TOPIC" ? mock.questionIds.length : undefined}
              label="अगला मॉक · Next mock"
              sublabel="नया, बिना दोहराव"
            />
          ) : (
            <Link href="/mock" className="btn-primary">
              और मॉक · More mocks
            </Link>
          )}
          <ShareButton path={`/mock/m/${mock.id}`} title={mock.title} />
          <Link href={`/mock/m/${mock.id}`} prefetch={false} className="btn-ghost">
            दोबारा दें · Retake
          </Link>
        </div>
      </section>

      <section aria-labelledby="sec-h">
        <h2 id="sec-h" className="section-title">
          सेक्शन-वार विश्लेषण <span className="text-base font-normal text-slate-400">· Section-wise</span>
        </h2>
        <div className="glass mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-slate-400">
              <tr className="border-b border-white/10 text-right">
                <th className="px-4 py-3 text-left">Section</th>
                <th className="px-3 py-3">Score</th>
                <th className="px-3 py-3">✓</th>
                <th className="px-3 py-3">✗</th>
                <th className="px-3 py-3">–</th>
                <th className="px-3 py-3">Accuracy</th>
                <th className="px-3 py-3">Time</th>
              </tr>
            </thead>
            <tbody>
              {analysis.sections.map((s) => (
                <tr key={s.id} className="border-b border-white/5 text-right last:border-0">
                  <td className="px-4 py-3 text-left">
                    <span className="block text-white">{s.nameHi}</span>
                    <span className="text-xs text-slate-400">
                      {s.name}
                      {s.qualifying ? " · qualifying (not in total)" : ""}
                    </span>
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {fmtMarks(s.score)}/{fmtMarks(s.maxScore)}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-emerald-300">{s.correct}</td>
                  <td className="px-3 py-3 tabular-nums text-rose-300">{s.wrong}</td>
                  <td className="px-3 py-3 tabular-nums text-slate-400">{s.skipped}</td>
                  <td className="px-3 py-3 tabular-nums">
                    <span className="inline-flex items-center gap-2">
                      <span className="hidden h-1.5 w-16 overflow-hidden rounded bg-white/10 sm:inline-block">
                        <span className="block h-full bg-gradient-to-r from-neon to-neon-2" style={{ width: `${s.accuracy}%` }} />
                      </span>
                      {s.accuracy}%
                    </span>
                  </td>
                  <td className="px-3 py-3 tabular-nums text-slate-300">{fmtDur(s.timeSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">टॉपिक-वार · Topic-wise</h2>
          <ul className="mt-3 space-y-2">
            {analysis.topics.slice(0, 12).map((t) => {
              const l = topicLabel(t.subject, t.topic);
              return (
                <li key={`${t.subject}:${t.topic}`} className="flex items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {l.hi} <span className="text-xs text-slate-500">· {l.en}</span>
                  </span>
                  <span className="text-xs tabular-nums text-slate-400">
                    {t.correct}/{t.total}
                  </span>
                  <span className={`w-12 text-right font-semibold tabular-nums ${t.accuracy >= 70 ? "text-emerald-300" : t.accuracy >= 40 ? "text-amber-300" : "text-rose-300"}`}>
                    {t.correct + t.wrong ? `${t.accuracy}%` : "—"}
                  </span>
                </li>
              );
            })}
          </ul>
          {exam && weak.length ? (
            <div className="mt-4">
              <StartMockButton
                exam={exam.slug}
                type="TOPIC"
                topics={weak.map((t) => `${t.subject}:${t.topic}`)}
                count={15}
                label="कमज़ोर टॉपिक्स का अभ्यास"
                sublabel="Practise weak topics"
                variant="ghost"
              />
            </div>
          ) : null}
        </div>
        <div className="glass p-5">
          <h2 className="font-display text-lg font-bold text-white">समय विश्लेषण · Time analysis</h2>
          <p className="mt-2 text-sm text-slate-300">
            आपने औसतन <b className="text-white">{fmtDur(attempt.timeTakenSec / Math.max(1, items.length))}</b> प्रति प्रश्न लिए; आदर्श ≈{" "}
            <b className="text-white">{fmtDur(idealTotal / Math.max(1, items.length))}</b>.
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">सबसे ज़्यादा समय · Slowest questions</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {slowest.map((s) => (
              <li key={s.id}>
                <a href={`#q-${s.n}`} className="flex items-center gap-2 hover:text-neon">
                  <span className="w-9 shrink-0 text-xs text-slate-500">Q{s.n}</span>
                  <span className="min-w-0 flex-1 truncate">{s.questionHi}</span>
                  <span className={`shrink-0 tabular-nums ${s.timeSec! > s.idealTimeSec * 1.5 ? "text-amber-300" : "text-slate-300"}`}>
                    {fmtDur(s.timeSec!)} <span className="text-xs text-slate-500">/ {fmtDur(s.idealTimeSec)}</span>
                  </span>
                </a>
              </li>
            ))}
            {slowest.length === 0 ? <li className="text-slate-500">—</li> : null}
          </ul>
        </div>
      </section>

      <section aria-labelledby="sol-h">
        <h2 id="sol-h" className="section-title">
          हर प्रश्न का विश्लेषण <span className="text-base font-normal text-slate-400">· Full solutions</span>
        </h2>
        <div className="mt-2">
          <SolutionsList items={items} />
        </div>
      </section>
    </div>
  );
}
