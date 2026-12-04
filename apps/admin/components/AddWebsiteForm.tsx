"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@tk/db/pure";

export function AddWebsiteForm() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/websites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: fd.get("url"),
        title: fd.get("title"),
        description: fd.get("description") || "",
        category: fd.get("category") || undefined,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; site?: { domain: string; status: string } };
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error ?? `HTTP ${res.status}` });
    setMsg({ ok: true, text: `Added ${data.site?.domain} as ${data.site?.status}` });
    form.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-2 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-5">
      <input name="url" required placeholder="https://example.in" className="rounded border border-gray-300 px-2 py-1.5 text-sm sm:col-span-1" />
      <input name="title" required placeholder="Title" className="rounded border border-gray-300 px-2 py-1.5 text-sm sm:col-span-1" />
      <input name="description" placeholder="Short description (≤300)" maxLength={300} className="rounded border border-gray-300 px-2 py-1.5 text-sm sm:col-span-1" />
      <select name="category" defaultValue="" className="rounded border border-gray-300 px-2 py-1.5 text-sm">
        <option value="">Auto category</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <button disabled={busy} className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Adding…" : "Add website"}
      </button>
      {msg ? <p className={`text-xs sm:col-span-5 ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p> : null}
    </form>
  );
}
