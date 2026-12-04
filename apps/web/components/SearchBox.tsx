"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@tk/db/pure";

/**
 * Works without JS (plain GET form) and, with JS, updates ?q=&category= after a 300 ms debounce
 * using router.replace (no full navigation, no scroll jump). The list reads the same params.
 */
export function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const next = new URLSearchParams();
      if (q.trim()) next.set("q", q.trim());
      if (category) next.set("category", category);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
  }, [q, category, pathname, router]);

  return (
    <form action={pathname} method="get" role="search" className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="q" className="sr-only">
        Search websites
      </label>
      <input
        id="q"
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="खोजें… e.g. व्याकरण, mock test, typing"
        autoComplete="off"
        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      <label htmlFor="category" className="sr-only">
        Category
      </label>
      <select
        id="category"
        name="category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="rounded-xl border border-gray-300 bg-white px-3 py-3 text-base outline-none focus:border-brand-500"
      >
        <option value="">All categories / सभी</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white">
          Search
        </button>
      </noscript>
    </form>
  );
}
