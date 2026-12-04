"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BlockDomainForm() {
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/blocklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return setMsg(data.error ?? `HTTP ${res.status}`);
    setMsg(`Blocked ${domain}`);
    setDomain("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <input
        value={domain}
        onChange={(e) => setDomain(e.target.value)}
        required
        placeholder="domain.com"
        className="rounded border border-gray-300 px-2 py-1.5 text-sm"
      />
      <button className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white">Block domain</button>
      {msg ? <span className="text-xs text-gray-600">{msg}</span> : null}
    </form>
  );
}
