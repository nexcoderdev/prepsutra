import type { MetadataRoute } from "next";
import { SITE_URL } from "@tk/db/pure";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/mock/m/", "/mock/result/", "/mock/history", "/mock/bookmarks", "/mock/daily"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
