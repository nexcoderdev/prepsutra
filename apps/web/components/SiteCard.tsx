import Link from "next/link";
import { CATEGORY_EMOJI, fmtDate } from "@/lib/format";

export interface SiteCardData {
  domain: string;
  url: string;
  title: string;
  description: string | null;
  category: string;
  language: string;
  lastCheckedAt: Date | string | null;
}

export function SiteCard({ site }: { site: SiteCardData }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-brand-500 hover:shadow-md">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">
          <span aria-hidden>{CATEGORY_EMOJI[site.category] ?? "🔗"} </span>
          {site.category}
        </span>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{site.language === "HINDI" ? "हिंदी" : "हिंदी + English"}</span>
      </div>
      <h3 className="line-clamp-2 text-base font-semibold text-gray-900">
        <Link href={`/websites/${encodeURIComponent(site.domain)}`} prefetch className="hover:underline">
          {site.title}
        </Link>
      </h3>
      <p className="mt-0.5 text-xs text-gray-500">{site.domain}</p>
      {site.description ? <p className="mt-2 line-clamp-3 text-sm text-gray-700">{site.description}</p> : null}
      <div className="mt-auto flex items-center justify-between pt-3 text-xs text-gray-500">
        <span>Checked: {fmtDate(site.lastCheckedAt)}</span>
        <a href={site.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand-600 hover:text-brand-700">
          Visit →
        </a>
      </div>
    </article>
  );
}

export function SiteCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4">
      <div className="h-4 w-24 rounded bg-gray-200" />
      <div className="mt-3 h-5 w-3/4 rounded bg-gray-200" />
      <div className="mt-2 h-3 w-1/3 rounded bg-gray-200" />
      <div className="mt-3 h-12 rounded bg-gray-100" />
    </div>
  );
}
