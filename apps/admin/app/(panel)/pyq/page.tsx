import { EXAMS, PYQ_CSV_HEADER, prisma } from "@tk/db";
import { ImportForm } from "./ImportForm";
import { rebuildAllPyq } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const SAMPLE_JSON = `[
  {
    "examSlug": "ssc-cgl", "year": 2023, "shift": "14 July 2023 · Shift 1",
    "sourceRef": "https://ssc.gov.in/... (official answer key PDF)",
    "subject": "quant", "topic": "percentage",
    "questionEn": "…", "questionHi": "…",
    "optionsEn": ["…", "…", "…", "…"], "optionsHi": ["…", "…", "…", "…"],
    "answerIndex": 0,
    "explanationEn": "…", "explanationHi": "…",
    "conceptEn": "", "conceptHi": "", "shortcutEn": "", "shortcutHi": "",
    "wrongReasonsEn": ["", "…", "…", "…"], "wrongReasonsHi": ["", "…", "…", "…"],
    "difficulty": "MEDIUM"
  }
]`;

export default async function PyqPage({ searchParams }: { searchParams: { rebuilt?: string } }) {
  const [counts, papers] = await Promise.all([
    prisma.question.groupBy({ by: ["examSlug", "year"], where: { source: "PYQ" }, _count: { _all: true }, orderBy: [{ examSlug: "asc" }, { year: "desc" }] }),
    prisma.mock.count({ where: { type: "PYQ" } }),
  ]);
  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Add / import previous-year questions (PYQ)</h1>
        <p className="mt-1 text-sm text-gray-600">
          <b>PYQ is only for real past-paper questions.</b> Every row needs a <code>year</code> and a <code>sourceRef</code> (official paper / answer-key URL or
          document name). Rows without them are rejected. AI questions are never labelled PYQ — they show as “AI · PYQ pattern”. Imported rows are grouped into one PYQ paper
          per exam + year + shift automatically.
        </p>
      </div>
      {searchParams.rebuilt ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">PYQ papers rebuilt.</p> : null}
      <ImportForm exams={EXAMS.map((e) => ({ slug: e.slug, short: e.short }))} />
      <details className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Format help (JSON / CSV)</summary>
        <p className="mt-2">JSON: an array of objects. <code>answerIndex</code> is 0–3 (or set <code>&quot;answerBase&quot;: 1</code> for 1–4). Subject/topic keys must come from the catalogue (packages/db/src/exams/topics.ts).</p>
        <pre className="mt-2 overflow-x-auto rounded bg-gray-50 p-2 text-xs">{SAMPLE_JSON}</pre>
        <p className="mt-3">CSV header (answer = A–D or 1–4):</p>
        <pre className="mt-1 overflow-x-auto rounded bg-gray-50 p-2 text-xs">{PYQ_CSV_HEADER.join(",")}</pre>
      </details>
      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">PYQ in the bank ({papers} papers)</h2>
          <form action={rebuildAllPyq}>
            <button className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50">Rebuild all PYQ papers</button>
          </form>
        </div>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-gray-500">
            <tr>
              <th className="py-1">Exam</th>
              <th className="py-1">Year</th>
              <th className="py-1 text-right">Questions</th>
            </tr>
          </thead>
          <tbody>
            {counts.map((c) => (
              <tr key={`${c.examSlug}-${c.year}`} className="border-t border-gray-100">
                <td className="py-1">{c.examSlug}</td>
                <td className="py-1">{c.year}</td>
                <td className="py-1 text-right">{c._count._all}</td>
              </tr>
            ))}
            {counts.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-3 text-center text-gray-500">
                  No PYQ yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}
