import type { MetadataRoute } from "next";
import { SITE_URL } from "@tk/db/pure";
import { EXAMS } from "@tk/db/exams";
import { getSitemapRows } from "@/lib/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const rows = await getSitemapRows(500); // ACTIVE only
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/mock`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/syllabus`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/strategy`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...EXAMS.map((e) => ({ url: `${SITE_URL}/mock/${e.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: e.popular ? 0.9 : 0.8 })),
    { url: `${SITE_URL}/websites`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/deleted-websites`, lastModified: now, changeFrequency: "daily", priority: 0.3 },
    ...rows.map((r) => ({
      url: `${SITE_URL}/websites/${encodeURIComponent(r.domain)}`,
      lastModified: r.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
