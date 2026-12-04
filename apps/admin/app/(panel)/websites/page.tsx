import Link from "next/link";
import { LIST_CAP, prisma } from "@tk/db";
import { WebsiteRow } from "@/components/WebsiteRow";
import { AddWebsiteForm } from "@/components/AddWebsiteForm";
import { fmt } from "@/lib/format";

export const dynamic = "force-dynamic";

const TABS = ["ALL", "ACTIVE", "PENDING_REVIEW", "DELETED", "REJECTED"] as const;

export default async function AdminWebsitesPage({ searchParams }: { searchParams: { status?: string } }) {
  const tab = (TABS as readonly string[]).includes(searchParams.status ?? "") ? (searchParams.status as string) : "ALL";
  // FLAGGED rows live on /flagged only (no clickable links anywhere).
  const where = tab === "ALL" ? { status: { not: "FLAGGED" } } : { status: tab };
  const rows = await prisma.website.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: LIST_CAP,
    select: {
      id: true,
      domain: true,
      url: true,
      title: true,
      category: true,
      status: true,
      lastStatusCode: true,
      consecutiveFailures: true,
      lastCheckedAt: true,
      createdAt: true,
    },
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Websites</h1>
      <AddWebsiteForm />
      <nav className="flex flex-wrap gap-2 text-sm">
        {TABS.map((t) => (
          <Link
            key={t}
            href={t === "ALL" ? "/websites" : `/websites?status=${t}`}
            className={`rounded-full px-3 py-1 ${t === tab ? "bg-orange-600 text-white" : "border border-gray-300 bg-white text-gray-700"}`}
          >
            {t}
          </Link>
        ))}
        <Link href="/flagged" className="rounded-full border border-purple-300 bg-white px-3 py-1 text-purple-700">
          FLAGGED →
        </Link>
      </nav>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2">Site</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Health</th>
              <th className="px-3 py-2">Added</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-500">
                  No websites in this view.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <WebsiteRow
                  key={r.id}
                  row={{
                    id: r.id,
                    domain: r.domain,
                    url: r.url,
                    title: r.title,
                    category: r.category,
                    status: r.status,
                    lastStatusCode: r.lastStatusCode,
                    consecutiveFailures: r.consecutiveFailures,
                    lastChecked: fmt(r.lastCheckedAt),
                    created: fmt(r.createdAt),
                  }}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500">Showing up to {LIST_CAP}, newest first.</p>
    </div>
  );
}
