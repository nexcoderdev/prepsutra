import { EXAMS, aiConfigured, bankCounts, bankStats, dailyNeuronBudget, examDeficits, getAiBlock, neuronsUsedToday, prisma } from "@tk/db";
import { runClean, runGenSeed, runTopUp, runVideos } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export default async function BankPage({ searchParams }: { searchParams: { msg?: string } }) {
  const [stats, counts, neurons, hidden, block] = await Promise.all([bankStats(), bankCounts(), neuronsUsedToday(), prisma.question.count({ where: { hidden: true } }), getAiBlock()]);
  const ai = aiConfigured();
  const blockedNow = block && new Date(block.until).getTime() > Date.now();
  const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mock question bank</h1>
        <p className="text-sm text-gray-600">
          {stats.total} questions ({stats.verified} verified) · {stats.mocks} mocks · {stats.attempts} attempts ·{" "}
          {Object.entries(stats.bySource)
            .map(([k, v]) => `${k} ${v}`)
            .join(" · ")}
        </p>
        <p className={`mt-1 text-sm ${ai ? "text-emerald-700" : "text-amber-700"}`}>
          AI Worker: {ai ? "configured" : "not configured — set AI_WORKER_URL and AI_WORKER_KEY (see DEPLOY-MOCK.md). The site keeps serving the existing bank."}
        </p>
        <p className="mt-1 text-sm text-gray-600">
          Workers AI today (UTC): <b>{neurons.toLocaleString("en-IN")}</b> / {dailyNeuronBudget().toLocaleString("en-IN")} neurons · {hidden} questions hidden (cleaner + reports)
        </p>
        {block ? (
          <p className={`mt-1 rounded-lg px-3 py-2 text-sm ${blockedNow ? "bg-amber-50 text-amber-800" : "bg-gray-50 text-gray-600"}`}>
            {blockedNow ? (
              <>
                <b>AI quota blocked until {ist(block.until)}</b> — Workers AI answered 4006 (daily free allocation used up) since {ist(block.since)}. AI calls are skipped until then; mocks fill instantly from the generated (GEN) bank.
              </>
            ) : (
              <>Last AI quota block ended {ist(block.until)} — the next top-up probes Workers AI with one call first.</>
            )}
            <span className="block text-xs opacity-75">{block.reason}</span>
          </p>
        ) : null}
        <p className="mt-1 text-sm text-gray-600">
          Generated (GEN) questions: <b>{(stats.bySource.GEN ?? 0).toLocaleString("en-IN")}</b> — computed answers, real SVG figures for non-verbal reasoning; labelled “Practice · generated”, never PYQ/AI.
        </p>
      </div>
      {searchParams.msg ? <p className="rounded-lg bg-gray-100 px-3 py-2 text-sm">{searchParams.msg}</p> : null}
      <div className="flex flex-wrap gap-2">
        <form action={runVideos}>
          <button className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50">Run video-topics now (2 topics)</button>
        </form>
        <form action={runGenSeed}>
          <button className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50">Seed generated questions now</button>
        </form>
        <form action={runClean}>
          <button className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50">Clean bank now</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">Exam</th>
              <th className="px-3 py-2">Topics below target</th>
              <th className="px-3 py-2">Thinnest topics</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {EXAMS.map((e) => {
              const d = examDeficits(e, counts);
              return (
                <tr key={e.slug} className="border-t border-gray-100">
                  <td className="px-3 py-2 font-medium">{e.short}</td>
                  <td className="px-3 py-2">{d.length}</td>
                  <td className="px-3 py-2 text-xs text-gray-600">
                    {d
                      .slice(0, 4)
                      .map((x) => `${x.subject}:${x.topic} ${x.have}/${x.target}`)
                      .join(" · ") || "all topics at target ✓"}
                  </td>
                  <td className="px-3 py-2">
                    {d.length ? (
                      <form action={runTopUp}>
                        <input type="hidden" name="exam" value={e.slug} />
                        <button className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50">
                          Top up now
                        </button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
