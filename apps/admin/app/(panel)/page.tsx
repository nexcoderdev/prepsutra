import { prisma } from "@tk/db";
import { ApiButton } from "@/components/ApiButton";
import { StatCard } from "@/components/StatCard";
import { fmt, fmtMs } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [groups, runs, audits] = await Promise.all([
    prisma.website.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.agentRun.findMany({ orderBy: { startedAt: "desc" }, take: 5 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { id: true, action: true, entity: true, createdAt: true } }),
  ]);
  const count = (s: string) => groups.find((g) => g.status === s)?._count._all ?? 0;
  const total = groups.reduce((a, g) => a + g._count._all, 0);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <StatCard label="Total" value={total} href="/websites" />
        <StatCard label="Active" value={count("ACTIVE")} tone="green" href="/websites?status=ACTIVE" />
        <StatCard label="Pending review" value={count("PENDING_REVIEW")} tone="amber" href="/websites?status=PENDING_REVIEW" />
        <StatCard label="Flagged" value={count("FLAGGED")} tone="purple" href="/flagged" />
        <StatCard label="Dead" value={count("DELETED")} tone="red" href="/websites?status=DELETED" />
        <StatCard label="Rejected" value={count("REJECTED")} href="/websites?status=REJECTED" />
      </div>

      <section className="flex flex-wrap gap-6 rounded-xl border border-gray-200 bg-white p-4">
        <div>
          <p className="mb-2 text-sm text-gray-600">Search the web for new Hindi prep sites (≈1–4 min).</p>
          <ApiButton url="/api/admin/agent" label="Run Discovery" busyLabel="Discovering…" variant="primary" summarize="agent" />
        </div>
        <div>
          <p className="mb-2 text-sm text-gray-600">Ping ACTIVE + dead sites not checked recently.</p>
          <ApiButton url="/api/admin/health" label="Run Health Check" busyLabel="Checking…" variant="primary" summarize="health" />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Last 5 discovery runs</h2>
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-3 py-2">Started</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Saved / live / flagged</th>
                <th className="px-3 py-2">Skipped (excl / noise / blocked / dupes)</th>
                <th className="px-3 py-2">Search</th>
                <th className="px-3 py-2">Duration</th>
              </tr>
            </thead>
            <tbody>
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-gray-500">
                    No runs yet.
                  </td>
                </tr>
              ) : (
                runs.map((r) => {
                  const s = (r.stats ?? {}) as Record<string, any>;
                  return (
                    <tr key={r.id} className="border-t border-gray-100 align-top">
                      <td className="px-3 py-2">{fmt(r.startedAt)}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            r.status === "SUCCESS" ? "bg-emerald-100 text-emerald-800" : r.status === "FAILED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {r.status}
                        </span>
                        {r.error ? <p className="mt-1 max-w-xs text-xs text-red-700">{r.error}</p> : null}
                      </td>
                      <td className="px-3 py-2">
                        {s.discovered ?? "—"} / {s.published ?? "—"} / {s.flagged ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        {s.skippedExcluded ?? "—"} / {s.skippedNoise ?? "—"} / {s.skippedBlocked ?? "—"} / {s.skippedDupes ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {s.searchProviders ? Object.entries(s.searchProviders as Record<string, number>).map(([k, v]) => `${k}:${v}`).join(", ") || "none" : "—"}
                        {Array.isArray(s.searchErrors) && s.searchErrors.length ? <span className="block text-red-700">{s.searchErrors.length} errors</span> : null}
                      </td>
                      <td className="px-3 py-2">{fmtMs(s.durationMs)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Recent audit log</h2>
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm">
          {audits.length === 0 ? <li className="px-3 py-3 text-gray-500">Nothing yet.</li> : null}
          {audits.map((a) => (
            <li key={a.id} className="flex justify-between gap-3 px-3 py-2">
              <span>
                <strong>{a.action}</strong> · {a.entity}
              </span>
              <span className="text-gray-500">{fmt(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
