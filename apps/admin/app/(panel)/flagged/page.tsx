import { LIST_CAP, prisma } from "@tk/db";
import { ApiButton } from "@/components/ApiButton";
import { fmt } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Leak/piracy quarantine. Domains are shown as PLAIN TEXT only — never as links.
 *  - Delete: removes the row only (may be rediscovered and flagged again)
 *  - Block:  adds the domain to the blocklist and removes the row
 *  - Not a leak → Approve: sets ACTIVE (still refused for excluded/noise/blocked domains)
 */
export default async function FlaggedPage() {
  const rows = await prisma.website.findMany({
    where: { status: "FLAGGED" },
    orderBy: { discoveredAt: "desc" },
    take: LIST_CAP,
    select: { id: true, domain: true, flagReason: true, discoveredAt: true },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Flagged (review)</h1>
        <p className="text-sm text-gray-600">
          Possible leak / piracy sites. Never shown publicly. Domains are plain text on purpose — do not visit them from here.
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">Domain</th>
              <th className="px-3 py-2">Reason / matched keyword</th>
              <th className="px-3 py-2">Discovered</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-gray-500">
                  Nothing flagged. 🎉
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-2 font-mono text-gray-900">{r.domain}</td>
                  <td className="px-3 py-2 text-gray-700">{r.flagReason ?? "—"}</td>
                  <td className="px-3 py-2 text-gray-600">{fmt(r.discoveredAt)}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap items-start gap-2">
                      <ApiButton
                        url={`/api/admin/websites/${r.id}`}
                        method="DELETE"
                        label="Delete"
                        variant="secondary"
                        confirmText={`Delete ${r.domain}? It is NOT blocked and may be rediscovered.`}
                      />
                      <ApiButton
                        url={`/api/admin/websites/${r.id}/block`}
                        label="Block"
                        variant="danger"
                        confirmText={`Block ${r.domain}? It will be removed and discovery will never save it again.`}
                      />
                      <ApiButton
                        url={`/api/admin/websites/${r.id}/status`}
                        body={{ status: "ACTIVE" }}
                        label="Not a leak → Approve"
                        variant="success"
                        confirmText={`Publish ${r.domain} on the public site?`}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
