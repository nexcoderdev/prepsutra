import { listReports, prisma, topicLabel } from "@tk/db";
import { resolveReports } from "./actions";

export const dynamic = "force-dynamic";

const REASON_LABEL: Record<string, string> = {
  "wrong-answer": "Wrong answer",
  incomplete: "Incomplete / cut off",
  "needs-figure": "Needs a figure",
  translation: "Hindi/English mismatch",
  typo: "Typo / formatting",
  other: "Other",
};

export default async function ReportsPage({ searchParams }: { searchParams: { resolved?: string } }) {
  const resolved = searchParams.resolved === "1";
  const [reports, hiddenAuto, hiddenReports] = await Promise.all([
    listReports({ resolved, take: 300 }),
    prisma.question.count({ where: { hidden: true, flagReason: { startsWith: "auto:" } } }),
    prisma.question.count({ where: { hidden: true, flagReason: { startsWith: "reports:" } } }),
  ]);
  // one card per question, newest report first
  const byQ = new Map<string, typeof reports>();
  for (const r of reports) byQ.set(r.questionId, [...(byQ.get(r.questionId) ?? []), r]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Reported questions</h1>
        <p className="text-sm text-gray-600">
          Students tap “Report issue” on the test or solutions screen. A question with 2 reports is hidden from new mocks automatically. The bank cleaner has hidden{" "}
          <b>{hiddenAuto}</b> questions (figure needed / cut off / broken math); reports have hidden <b>{hiddenReports}</b>.
        </p>
        <p className="mt-2 text-sm">
          <a href="/reports" className={`mr-3 ${resolved ? "text-gray-500" : "font-semibold text-orange-700"}`}>
            Open
          </a>
          <a href="/reports?resolved=1" className={resolved ? "font-semibold text-orange-700" : "text-gray-500"}>
            Resolved
          </a>
        </p>
      </div>
      {byQ.size === 0 ? <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500">No {resolved ? "resolved" : "open"} reports.</p> : null}
      <ul className="space-y-3">
        {[...byQ.entries()].map(([qid, list]) => {
          const q = list[0]!.question;
          const t = q ? topicLabel(q.subject, q.topic) : null;
          return (
            <li key={qid} className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono">{qid}</span>
                {q ? (
                  <>
                    <span>{q.source}</span>
                    <span>{t?.en}</span>
                    <span>reports: {q.reportCount}</span>
                    {q.hidden ? <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700">hidden · {q.flagReason}</span> : <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-700">live</span>}
                  </>
                ) : (
                  <span>question deleted</span>
                )}
              </div>
              {q ? (
                <>
                  <p className="mt-2 whitespace-pre-line font-medium">{q.questionEn}</p>
                  <p className="mt-1 whitespace-pre-line text-gray-600">{q.questionHi}</p>
                  <ol className="mt-2 grid gap-1 sm:grid-cols-2">
                    {q.optionsEn.map((o, i) => (
                      <li key={i} className={i === q.answerIndex ? "font-semibold text-emerald-700" : ""}>
                        {"ABCD"[i]}) {o}
                      </li>
                    ))}
                  </ol>
                </>
              ) : null}
              <ul className="mt-3 space-y-1 border-t border-gray-100 pt-2 text-xs">
                {list.map((r) => (
                  <li key={r.id}>
                    <b>{REASON_LABEL[r.reason] ?? r.reason}</b>
                    {r.note ? ` — “${r.note}”` : ""} <span className="text-gray-400">· {r.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span>
                  </li>
                ))}
              </ul>
              {!resolved && q ? (
                <form action={resolveReports} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="questionId" value={qid} />
                  <button name="action" value="dismiss" className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-50">
                    Dismiss (keep)
                  </button>
                  <button name="action" value="restore" className="rounded border border-emerald-300 px-2 py-1 text-emerald-700 hover:bg-emerald-50">
                    Fine — restore to mocks
                  </button>
                  <button name="action" value="hide" className="rounded border border-amber-300 px-2 py-1 text-amber-700 hover:bg-amber-50">
                    Hide
                  </button>
                  <button name="action" value="delete" className="rounded border border-rose-300 px-2 py-1 text-rose-700 hover:bg-rose-50">
                    Delete
                  </button>
                  <a href={`/questions?q=${encodeURIComponent((q.questionEn ?? "").slice(0, 40))}`} className="px-2 py-1 text-orange-700 underline">
                    Edit answer
                  </a>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
