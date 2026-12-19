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
    <article className="glass glass-hover flex h-full flex-col p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-neon/10 px-2 py-0.5 font-medium text-neon">
          <span aria-hidden>{CATEGORY_EMOJI[site.category] ?? "🔗"} </span>
          {site.category}
        </span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-slate-400">{site.language === "HINDI" ? "हिंदी" : "हिंदी + English"}</span>
      </div>
      <h3 className="line-clamp-2 text-base font-semibold text-white">
        <Link href={`/websites/${encodeURIComponent(site.domain)}`} prefetch className="hover:underline">
          {site.title}
        </Link>
      </h3>
      <p className="mt-0.5 text-xs text-slate-400">{site.domain}</p>
      {site.description ? <p className="mt-2 line-clamp-3 text-sm text-slate-300">{site.description}</p> : null}
      <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-400">
        <span>Checked: {fmtDate(site.lastCheckedAt)}</span>
        <a href={site.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-neon hover:text-neon-soft">
          Visit →
        </a>
      </div>
    </article>
  );
}

export function SiteCardSkeleton() {
  return (
    <div className="glass p-4">
      <div className="h-4 w-24 skeleton" />
      <div className="mt-3 h-5 w-3/4 skeleton" />
      <div className="mt-2 h-3 w-1/3 skeleton" />
      <div className="mt-3 h-12 skeleton" />
    </div>
  );
}
