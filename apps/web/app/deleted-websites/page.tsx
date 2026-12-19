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
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">बंद वेबसाइटें · Dead websites</h1>
        <p className="text-slate-400">
          These sites failed several health checks in a row. They return to the main list automatically if they come back online.
        </p>
      </header>
      {sites.length === 0 ? (
        <div className="glass border-dashed p-10 text-center">
          <p aria-hidden className="text-4xl">
            🎉
          </p>
          <p className="mt-3 font-semibold">No dead sites right now.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {sites.map((s) => (
            <li key={s.id} className="glass p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-rose-400/15 px-2 py-0.5 font-semibold text-rose-300">{reasonLabel(s.lastStatusCode)}</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-slate-400">{s.category}</span>
              </div>
              <h2 className="mt-2 font-semibold text-white">{s.title}</h2>
              <p className="text-xs text-slate-400">{s.domain}</p>
              {s.description ? <p className="mt-2 line-clamp-2 text-sm text-slate-400">{s.description}</p> : null}
              <p className="mt-3 text-sm text-slate-300">
                Last working: <strong>{fmtDate(s.lastSeenOnlineAt)}</strong>
                <span className="text-slate-400"> · {s.consecutiveFailures} failed checks · checked {fmtDate(s.lastCheckedAt)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
