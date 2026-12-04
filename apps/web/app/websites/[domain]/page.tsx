import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_NAME, SITE_URL } from "@tk/db/pure";
import { getByDomain, getTopDomains } from "@/lib/queries";
import { CATEGORY_EMOJI, fmtDate, fmtDateTime, reasonLabel } from "@/lib/format";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<Array<{ domain: string }>> {
  try {
    const domains = await getTopDomains(100);
    return domains.map((domain) => ({ domain }));
  } catch {
    return [];
  }
}

function decode(param: string): string {
  try {
    return decodeURIComponent(param).toLowerCase();
  } catch {
    return param.toLowerCase();
  }
}

export async function generateMetadata({ params }: { params: { domain: string } }): Promise<Metadata> {
  const site = await getByDomain(decode(params.domain));
  if (!site) return { title: "Not found", robots: { index: false } };
  return {
    title: `${site.title} (${site.domain})`,
    description: site.description ?? `${site.title} — ${site.category} | ${SITE_NAME}`,
    alternates: { canonical: `/websites/${encodeURIComponent(site.domain)}` },
    robots: site.status === "ACTIVE" ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function WebsiteDetailPage({ params }: { params: { domain: string } }) {
  const site = await getByDomain(decode(params.domain));
  if (!site) notFound();
  const active = site.status === "ACTIVE";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.title,
    url: site.url,
    description: site.description ?? undefined,
    inLanguage: site.language === "HINDI" ? "hi" : ["hi", "en"],
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  };
  const rows: Array<[string, string]> = [
    ["Domain", site.domain],
    ["Category", `${CATEGORY_EMOJI[site.category] ?? "🔗"} ${site.category}`],
    ["Language", site.language === "HINDI" ? "हिंदी" : "हिंदी + English"],
    ["Status", active ? "✅ Active" : "🪦 Dead"],
    ["Last checked", fmtDateTime(site.lastCheckedAt)],
    ["Last status code", site.lastStatusCode === null ? "—" : String(site.lastStatusCode)],
    ["Consecutive failures", String(site.consecutiveFailures)],
    ["Last seen online", fmtDate(site.lastSeenOnlineAt)],
    ["Listed since", fmtDate(site.discoveredAt)],
  ];
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      {active ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /> : null}
      <nav className="text-sm text-gray-500" aria-label="Breadcrumb">
        <Link href="/websites" className="hover:underline">
          Websites
        </Link>{" "}
        / {site.domain}
      </nav>
      <header className="rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold sm:text-3xl">{site.title}</h1>
        {site.description ? <p className="mt-3 text-gray-700">{site.description}</p> : null}
        {active ? (
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-6 inline-block rounded-xl bg-brand-600 px-6 py-3 text-lg font-semibold text-white shadow hover:bg-brand-700"
          >
            Visit Site →
          </a>
        ) : (
          <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">
            यह वेबसाइट अभी काम नहीं कर रही ({reasonLabel(site.lastStatusCode)}). Last working: {fmtDate(site.lastSeenOnlineAt)}.
          </p>
        )}
      </header>
      <section className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">Details</h2>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-gray-100 py-1 text-sm">
              <dt className="text-gray-500">{k}</dt>
              <dd className="text-right font-medium text-gray-900">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}
