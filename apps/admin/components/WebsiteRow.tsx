"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, WEBSITE_STATUSES } from "@tk/db/pure";
import { ApiButton } from "./ApiButton";

export interface AdminRow {
  id: string;
  domain: string;
  url: string;
  title: string;
  category: string;
  status: string;
  lastStatusCode: number | null;
  consecutiveFailures: number;
  lastChecked: string;
  created: string;
}

export function WebsiteRow({ row }: { row: AdminRow }) {
  const router = useRouter();
  const [status, setStatus] = useState(row.status);
  const [category, setCategory] = useState(row.category);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = status !== row.status || category !== row.category;

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch(`/api/admin/websites/${row.id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, category }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setSaving(false);
    if (!res.ok) {
      setMsg(data.error ?? `HTTP ${res.status}`);
      return;
    }
    setMsg("Saved");
    router.refresh();
  }

  return (
    <tr className="border-b border-gray-100 align-top">
      <td className="px-3 py-2">
        <div className="font-medium text-gray-900">{row.title}</div>
        {row.status === "FLAGGED" ? (
          <div className="text-xs text-gray-500">{row.domain}</div>
        ) : (
          <a href={row.url} target="_blank" rel="noopener noreferrer nofollow" className="text-xs text-orange-700 hover:underline">
            {row.domain}
          </a>
        )}
      </td>
      <td className="px-3 py-2">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-gray-300 px-2 py-1 text-sm">
          {WEBSITE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-gray-300 px-2 py-1 text-sm">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2 text-xs text-gray-600">
        {row.lastStatusCode ?? "—"} · fails {row.consecutiveFailures}
        <br />
        {row.lastChecked}
      </td>
      <td className="px-3 py-2 text-xs text-gray-600">{row.created}</td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap items-start gap-2">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <ApiButton url={`/api/admin/websites/${row.id}/check`} label="Check" busyLabel="Checking…" />
          <ApiButton
            url={`/api/admin/websites/${row.id}`}
            method="DELETE"
            label="Delete"
            variant="danger"
            confirmText={`Delete ${row.domain}? (row only — it can be rediscovered)`}
          />
        </div>
        {msg ? <p className="mt-1 text-xs text-gray-600">{msg}</p> : null}
      </td>
    </tr>
  );
}
