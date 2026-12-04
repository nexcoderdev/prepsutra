import { getBlocklist } from "@tk/db";
import { ApiButton } from "@/components/ApiButton";
import { BlockDomainForm } from "@/components/BlockDomainForm";

export const dynamic = "force-dynamic";

export default async function BlocklistPage() {
  const list = await getBlocklist();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Blocklist</h1>
        <p className="text-sm text-gray-600">
          Blocked domains (and their subdomains) are never saved by discovery and cannot be added or approved manually. Unblocking lets
          discovery find them again (they will be re-checked for leaks).
        </p>
      </div>
      <BlockDomainForm />
      <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
        {list.length === 0 ? <li className="px-3 py-4 text-sm text-gray-500">No blocked domains.</li> : null}
        {list.map((d) => (
          <li key={d} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="font-mono text-sm">{d}</span>
            <ApiButton url="/api/admin/blocklist" method="DELETE" body={{ domain: d }} label="Unblock" confirmText={`Unblock ${d}?`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
