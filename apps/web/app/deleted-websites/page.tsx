import type { Metadata } from "next";
import { getDeleted } from "@/lib/queries";
import { fmtDate, reasonLabel } from "@/lib/format";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "बंद वेबसाइटें — Dead Hindi exam prep websites",
  description: "Hindi exam-prep websites that stopped working, with the last date they were online and the error they returned.",
  alternates: { canonical: "/deleted-websites" },
};

export default async function DeletedWebsitesPage() {
  const sites = await getDeleted();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold sm:text-3xl">बंद वेबसाइटें · Dead websites</h1>
        <p className="text-gray-600">
          These sites failed several health checks in a row. They return to the main list automatically if they come back online.
        </p>
      </header>
      {sites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p aria-hidden className="text-4xl">
            🎉
          </p>
          <p className="mt-3 font-semibold">No dead sites right now.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {sites.map((s) => (
            <li key={s.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700">{reasonLabel(s.lastStatusCode)}</span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{s.category}</span>
              </div>
              <h2 className="mt-2 font-semibold text-gray-900">{s.title}</h2>
              <p className="text-xs text-gray-500">{s.domain}</p>
              {s.description ? <p className="mt-2 line-clamp-2 text-sm text-gray-600">{s.description}</p> : null}
              <p className="mt-3 text-sm text-gray-700">
                Last working: <strong>{fmtDate(s.lastSeenOnlineAt)}</strong>
                <span className="text-gray-500"> · {s.consecutiveFailures} failed checks · checked {fmtDate(s.lastCheckedAt)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
