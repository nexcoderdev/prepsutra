"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SiteCard, type SiteCardData } from "./SiteCard";

function matches(site: SiteCardData, q: string, category: string): boolean {
  if (category && site.category !== category) return false;
  if (!q) return true;
  const hay = `${site.title} ${site.description ?? ""} ${site.domain} ${site.category}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((t) => hay.includes(t));
}

/**
 * Instant client-side filtering over the ISR-rendered list (≤ 200 ACTIVE sites).
 * When the catalogue is larger than the rendered cap, falls back to /api/websites (server full-text search).
 */
export function WebsiteBrowser({ initial, total }: { initial: SiteCardData[]; total: number }) {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const category = params.get("category") ?? "";
  const capped = total > initial.length;
  const [remote, setRemote] = useState<SiteCardData[] | null>(null);

  useEffect(() => {
    if (!capped || (!q && !category)) {
      setRemote(null);
      return;
    }
    const ctrl = new AbortController();
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (category) qs.set("category", category);
    fetch(`/api/websites?${qs.toString()}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { items: SiteCardData[] }) => setRemote(j.items))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [capped, q, category]);

  const items = useMemo(() => remote ?? initial.filter((s) => matches(s, q, category)), [remote, initial, q, category]);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <p aria-hidden className="text-4xl">
          🔍
        </p>
        <p className="mt-3 font-semibold text-gray-800">कोई वेबसाइट नहीं मिली</p>
        <p className="text-sm text-gray-500">No websites match your search. Try another word or category.</p>
      </div>
    );
  }

  return (
    <>
      <p className="mb-3 text-sm text-gray-500" aria-live="polite">
        {items.length} website{items.length === 1 ? "" : "s"}
        {capped && !remote ? ` (showing first ${initial.length} of ${total})` : ""}
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => (
          <li key={s.domain}>
            <SiteCard site={s} />
          </li>
        ))}
      </ul>
    </>
  );
}
