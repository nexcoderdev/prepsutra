import type { Metadata } from "next";
import { Suspense } from "react";
import { SITE_NAME, SITE_URL } from "@tk/db/pure";
import { getAllActive } from "@/lib/queries";
import { SearchBox } from "@/components/SearchBox";
import { WebsiteBrowser } from "@/components/WebsiteBrowser";
import { SiteCardSkeleton } from "@/components/SiteCard";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "सभी वेबसाइटें — Hindi exam prep websites",
  description: "Search free Hindi competitive-exam preparation websites by category: mock tests, Hindi grammar, current affairs, PYQs, typing, study material.",
  alternates: { canonical: "/websites" },
};

function GridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <SiteCardSkeleton key={i} />
      ))}
    </div>
  );
}

export default async function WebsitesPage() {
  const { items, total } = await getAllActive();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} — websites`,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 100).map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/websites/${encodeURIComponent(s.domain)}`,
      name: s.title,
    })),
  };
  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">सभी वेबसाइटें</h1>
        <p className="text-slate-400">Free Hindi exam-prep websites — {total} active</p>
      </header>
      <Suspense fallback={<div className="skeleton h-12 rounded-xl" />}>
        <SearchBox />
      </Suspense>
      <Suspense fallback={<GridSkeleton />}>
        <WebsiteBrowser initial={items} total={total} />
      </Suspense>
    </div>
  );
}
