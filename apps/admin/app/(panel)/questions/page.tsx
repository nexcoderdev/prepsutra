import Link from "next/link";
import { EXAMS, Prisma, prisma, topicLabel } from "@tk/db";
import { sanitizeSvg } from "@tk/db/figure";
import { deleteQuestions, updateAnswer, verifyQuestions } from "./actions";

export const dynamic = "force-dynamic";

const SOURCES = ["", "AI", "VIDEO_TOPIC", "PYQ", "SAMPLE", "GEN"] as const;
const PAGE = 50;

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: { source?: string; verified?: string; exam?: string; q?: string; page?: string; subject?: string };
}) {
  const source = SOURCES.includes((searchParams.source ?? "") as (typeof SOURCES)[number]) ? searchParams.source ?? "" : "";
  const page = Math.max(1, Number(searchParams.page) || 1);
  const where: Prisma.QuestionWhereInput = {
    ...(source ? { source: source as "AI" | "VIDEO_TOPIC" | "PYQ" | "SAMPLE" | "GEN" } : {}),
    ...(searchParams.verified === "yes" ? { verified: true } : searchParams.verified === "no" ? { verified: false } : {}),
    ...(searchParams.exam ? { examSlug: searchParams.exam } : {}),
    ...(searchParams.subject ? { subject: searchParams.subject } : {}),
    ...(searchParams.q ? { OR: [{ questionEn: { contains: searchParams.q, mode: "insensitive" } }, { questionHi: { contains: searchParams.q } }] } : {}),
  };
  const [rows, total, bySource] = await Promise.all([
    prisma.question.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    prisma.question.count({ where }),
    prisma.question.groupBy({ by: ["source", "verified"], _count: { _all: true } }),
  ]);
  const qs = (o: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...searchParams, ...o })) if (v !== undefined && v !== "") p.set(k, String(v));
    return `/questions?${p.toString()}`;
  };
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Question bank — review</h1>
        <p className="text-sm text-gray-600">
          Review AI questions: verify good ones, fix a wrong answer, or delete. PYQ questions are added on the{" "}
          <Link href="/pyq" className="text-orange-700 underline">
            PYQ import
          </Link>{" "}
          page only.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {bySource.map((g) => (
          <span key={`${g.source}-${g.verified}`} className="rounded-full bg-gray-100 px-2 py-1">
            {g.source} · {g.verified ? "verified" : "unverified"}: <b>{g._count._all}</b>
          </span>
        ))}
      </div>
      <form className="flex flex-wrap items-end gap-2 rounded-xl border border-gray-200 bg-white p-3 text-sm" action="/questions">
        <label>
          Source
          <select name="source" defaultValue={source} className="ml-1 rounded border border-gray-300 px-2 py-1">
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s || "any"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Verified
          <select name="verified" defaultValue={searchParams.verified ?? ""} className="ml-1 rounded border border-gray-300 px-2 py-1">
            <option value="">any</option>
            <option value="no">no</option>
            <option value="yes">yes</option>
          </select>
        </label>
        <label>
          Exam
          <select name="exam" defaultValue={searchParams.exam ?? ""} className="ml-1 rounded border border-gray-300 px-2 py-1">
            <option value="">any</option>
            {EXAMS.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.short}
              </option>
            ))}
          </select>
        </label>
        <input name="q" defaultValue={searchParams.q ?? ""} placeholder="search text" className="rounded border border-gray-300 px-2 py-1" />
        <button className="rounded bg-orange-600 px-3 py-1.5 font-semibold text-white">Filter</button>
        <span className="ml-auto text-gray-500">{total} questions</span>
      </form>

      <form id="bulk" className="flex flex-wrap gap-2 text-sm">
        <button formAction={verifyQuestions} className="rounded bg-emerald-600 px-3 py-1.5 font-semibold text-white">
          Verify selected
        </button>
        <button formAction={deleteQuestions} className="rounded bg-red-600 px-3 py-1.5 font-semibold text-white">
          Delete selected
        </button>
        <span className="self-center text-xs text-gray-500">Tick rows below, then choose an action.</span>
      </form>

      <ul className="space-y-3">
        {rows.map((q) => {
          const t = topicLabel(q.subject, q.topic);
          return (
            <li key={q.id} className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                <input type="checkbox" name="id" value={q.id} form="bulk" className="h-4 w-4" aria-label="select" />
                <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold">{q.source}</span>
                {q.pyqStyle && q.source !== "PYQ" ? <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-800">PYQ pattern (AI)</span> : null}
                {q.verified ? <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">verified</span> : <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">unverified</span>}
                <span>{q.examSlug ?? "shared"}</span>
                <span>
                  {q.subject} › {t.en}
                  {q.subtopic ? ` › ${q.subtopic}` : ""}
                </span>
                <span>{q.difficulty}</span>
                {q.year ? <span>{q.year} {q.shift}</span> : null}
                <span>
                  {q.attemptCount ? `${Math.round((q.correctCount / q.attemptCount) * 100)}% of ${q.attemptCount} correct` : "no attempts"}
                </span>
                {q.sourceRef ? (
                  /^https?:/.test(q.sourceRef) ? (
                    <a href={q.sourceRef} target="_blank" rel="noopener noreferrer" className="text-orange-700 underline">
                      source ↗
                    </a>
                  ) : (
                    <span className="text-gray-500">{q.sourceRef.slice(0, 60)}</span>
                  )
                ) : null}
              </div>
              <p className="mt-2 font-medium text-gray-900">{q.questionEn}</p>
              <p className="text-gray-700">{q.questionHi}</p>
              {q.stemSvg ? <div className="mt-2 max-w-xs text-gray-900 [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: sanitizeSvg(q.stemSvg) }} /> : null}
              <ol className="mt-2 grid gap-1 sm:grid-cols-2">
                {q.optionsEn.map((o, i) => (
                  <li key={i} className={`rounded px-2 py-1 ${i === q.answerIndex ? "bg-emerald-50 font-semibold text-emerald-900" : "bg-gray-50"}`}>
                    {"ABCD"[i]}. {q.optionSvgs?.[i] ? <span className="inline-block w-20 align-middle text-gray-900 [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: sanitizeSvg(q.optionSvgs[i]) }} /> : null} {o} <span className="text-gray-500">/ {q.optionsHi[i]}</span>
                  </li>
                ))}
              </ol>
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-gray-500">Explanation, concept, trick, wrong-option reasons</summary>
                <p className="mt-1">{q.explanationEn}</p>
                <p className="text-gray-700">{q.explanationHi}</p>
                {q.conceptEn ? <p className="mt-1 text-xs">Concept: {q.conceptEn}</p> : null}
                {q.shortcutEn ? <p className="text-xs">Trick: {q.shortcutEn}</p> : null}
                <ul className="mt-1 text-xs text-gray-600">
                  {q.wrongReasonsEn.map((w, i) => (w ? <li key={i}>{"ABCD"[i]}: {w}</li> : null))}
                </ul>
              </details>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <form action={verifyQuestions}>
                  <input type="hidden" name="id" value={q.id} />
                  <input type="hidden" name="value" value={q.verified ? "false" : "true"} />
                  <button className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">{q.verified ? "Unverify" : "Verify ✓"}</button>
                </form>
                <form action={updateAnswer} className="flex items-center gap-1 text-xs">
                  <input type="hidden" name="id" value={q.id} />
                  <select name="answerIndex" defaultValue={q.answerIndex} className="rounded border border-gray-300 px-1 py-1">
                    {[0, 1, 2, 3].map((i) => (
                      <option key={i} value={i}>
                        {"ABCD"[i]}
                      </option>
                    ))}
                  </select>
                  <button className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-50">Set answer + verify</button>
                </form>
                <form action={deleteQuestions}>
                  <input type="hidden" name="id" value={q.id} />
                  <button className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50">Delete</button>
                </form>
              </div>
            </li>
          );
        })}
        {rows.length === 0 ? <li className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">No questions match.</li> : null}
      </ul>
      <div className="flex justify-between text-sm">
        {page > 1 ? <Link href={qs({ page: page - 1 })}>← Prev</Link> : <span />}
        {page * PAGE < total ? <Link href={qs({ page: page + 1 })}>Next →</Link> : <span />}
      </div>
    </div>
  );
}
