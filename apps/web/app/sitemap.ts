import type { MetadataRoute } from "next";
import { SITE_URL } from "@tk/db/pure";
import { getSitemapRows } from "@/lib/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const rows = await getSitemapRows(500); // ACTIVE only
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/websites`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/deleted-websites`, lastModified: now, changeFrequency: "daily", priority: 0.3 },
    ...rows.map((r) => ({
      url: `${SITE_URL}/websites/${encodeURIComponent(r.domain)}`,
      lastModified: r.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
