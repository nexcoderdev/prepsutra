import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { CATEGORIES } from "@tk/db/pure";
import { getDeleted, searchActive } from "@/lib/queries";

// Node runtime (Prisma engine); responses are CDN-cached via Cache-Control, so the runtime choice does not affect speed.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = "public, s-maxage=60, stale-while-revalidate=300";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const status = (sp.get("status") ?? "ACTIVE").toUpperCase();
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  const rawCat = sp.get("category") ?? "";
  const category = (CATEGORIES as readonly string[]).includes(rawCat) ? rawCat : "";

  // Only public statuses are ever served. FLAGGED / PENDING_REVIEW / REJECTED -> 400.
  if (status !== "ACTIVE" && status !== "DELETED") {
    return NextResponse.json({ error: "status must be ACTIVE or DELETED" }, { status: 400 });
  }

  let items: Array<Record<string, unknown>>;
  if (status === "ACTIVE") {
    const rows = await searchActive(q, category);
    items = rows.map((r) => ({
      id: r.id,
      domain: r.domain,
      url: r.url,
      title: r.title,
      description: r.description,
      category: r.category,
      language: r.language,
      lastCheckedAt: r.lastCheckedAt,
    }));
  } else {
    const rows = await getDeleted();
    items = rows
      .filter((r) => (!category || r.category === category) && (!q || `${r.title} ${r.domain}`.toLowerCase().includes(q.toLowerCase())))
      .map((r) => ({
        id: r.id,
        domain: r.domain,
        title: r.title,
        description: r.description,
        category: r.category,
        lastStatusCode: r.lastStatusCode,
        lastSeenOnlineAt: r.lastSeenOnlineAt,
      }));
  }

  const body = JSON.stringify({ count: items.length, items });
  const etag = `W/"${createHash("sha1").update(body).digest("base64url")}"`;
  if (req.headers.get("if-none-match") === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag, "Cache-Control": CACHE } });
  }
  return new NextResponse(body, {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": CACHE, ETag: etag },
  });
}
