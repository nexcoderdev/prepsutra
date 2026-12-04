import Link from "next/link";
import { prisma } from "@tk/db";
import { fmt } from "@/lib/format";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const MAX = 100;

export default async function QueriesPage({ searchParams }: { searchParams: { page?: string } }) {
  const total = Math.min(await prisma.searchQuery.count(), MAX);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1));
  const rows = await prisma.searchQuery.findMany({
    orderBy: { usedAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: Math.min(PAGE_SIZE, MAX - (page - 1) * PAGE_SIZE),
  });
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Search queries</h1>
      <p className="text-sm text-gray-600">Last {MAX} queries used by the discovery agent.</p>
      <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
        {rows.length === 0 ? <li className="px-3 py-4 text-sm text-gray-500">No queries yet — run discovery.</li> : null}
        {rows.map((r) => (
          <li key={r.id} className="flex justify-between gap-3 px-3 py-2 text-sm">
            <span>{r.queryText}</span>
            <span className="shrink-0 text-gray-500">{fmt(r.usedAt)}</span>
          </li>
        ))}
      </ul>
      <nav className="flex items-center gap-3 text-sm">
        {page > 1 ? (
          <Link href={`/queries?page=${page - 1}`} className="rounded border border-gray-300 bg-white px-3 py-1">
            ← Newer
          </Link>
        ) : null}
        <span className="text-gray-600">
          Page {page} / {pages}
        </span>
        {page < pages ? (
          <Link href={`/queries?page=${page + 1}`} className="rounded border border-gray-300 bg-white px-3 py-1">
            Older →
          </Link>
        ) : null}
      </nav>
    </div>
  );
}
