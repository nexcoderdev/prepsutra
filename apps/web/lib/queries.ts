import { unstable_cache } from "next/cache";
import { prisma, Prisma, LIST_CAP } from "@tk/db";

/**
 * Every public query reads ONLY status = ACTIVE (or DELETED for the dead-sites page).
 * PENDING_REVIEW / FLAGGED / REJECTED never leave the database through this app.
 *
 * `safe()` sits OUTSIDE unstable_cache so DB failures (e.g. `next build` without a live DB)
 * return empty data and are not cached.
 */
export async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.warn("[db] query failed, serving fallback:", err instanceof Error ? err.message.split("\n")[0] : err);
    return fallback;
  }
}

export const TAG = "websites";

export const publicCardSelect = {
  id: true,
  domain: true,
  url: true,
  title: true,
  description: true,
  category: true,
  language: true,
  lastCheckedAt: true,
} satisfies Prisma.WebsiteSelect;

export type PublicSite = Prisma.WebsiteGetPayload<{ select: typeof publicCardSelect }>;

/** unstable_cache serialises to JSON, so Dates come back as strings — normalise. */
function reviveDates<T extends Record<string, unknown>>(row: T, keys: string[]): T {
  const out: Record<string, unknown> = { ...row };
  for (const k of keys) if (typeof out[k] === "string") out[k] = new Date(out[k] as string);
  return out as T;
}

export interface Stats {
  total: number;
  active: number;
  deleted: number;
  categories: number;
}

const _getStats = unstable_cache(
  async (): Promise<Stats> => {
    const [active, deleted, cats] = await Promise.all([
      prisma.website.count({ where: { status: "ACTIVE" } }),
      prisma.website.count({ where: { status: "DELETED" } }),
      prisma.website.groupBy({ by: ["category"], where: { status: "ACTIVE" } }),
    ]);
    return { total: active + deleted, active, deleted, categories: cats.length };
  },
  ["public-stats"],
  { revalidate: 60, tags: [TAG] },
);
export const getStats = () => safe(_getStats, { total: 0, active: 0, deleted: 0, categories: 0 });

const _getRecentActive = unstable_cache(
  async (limit: number) =>
    prisma.website.findMany({
      where: { status: "ACTIVE" },
      select: publicCardSelect,
      orderBy: { discoveredAt: "desc" },
      take: Math.min(limit, LIST_CAP),
    }),
  ["recent-active"],
  { revalidate: 60, tags: [TAG] },
);
export const getRecentActive = (limit = 6) =>
  safe(async () => (await _getRecentActive(limit)).map((r) => reviveDates(r, ["lastCheckedAt"])), [] as PublicSite[]);

const _getAllActive = unstable_cache(
  async () => {
    const [items, total] = await Promise.all([
      prisma.website.findMany({
        where: { status: "ACTIVE" },
        select: publicCardSelect,
        orderBy: [{ category: "asc" }, { title: "asc" }],
        take: LIST_CAP,
      }),
      prisma.website.count({ where: { status: "ACTIVE" } }),
    ]);
    return { items, total };
  },
  ["all-active"],
  { revalidate: 60, tags: [TAG] },
);
export const getAllActive = () =>
  safe(
    async () => {
      const r = await _getAllActive();
      return { items: r.items.map((i) => reviveDates(i, ["lastCheckedAt"])), total: r.total };
    },
    { items: [] as PublicSite[], total: 0 },
  );

/** Build a prefix tsquery from user input ("hind gram" -> "hind:* & gram:*"). Letters, digits and Devanagari marks only. */
export function toPrefixTsQuery(q: string): string | null {
  const tokens = q
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  return tokens.length ? tokens.map((t) => `${t}:*`).join(" & ") : null;
}

const _searchActive = unstable_cache(
  async (q: string, category: string): Promise<PublicSite[]> => {
    const ts = toPrefixTsQuery(q);
    if (!ts) {
      return prisma.website.findMany({
        where: { status: "ACTIVE", ...(category ? { category } : {}) },
        select: publicCardSelect,
        orderBy: { title: "asc" },
        take: LIST_CAP,
      });
    }
    // Same expression as the GIN index in packages/db/prisma/sql/fts.sql.
    const catFilter = category ? Prisma.sql`AND "category" = ${category}` : Prisma.empty;
    const like = `%${q.trim().toLowerCase()}%`;
    return prisma.$queryRaw<PublicSite[]>`
      SELECT "id", "domain", "url", "title", "description", "category", "language", "lastCheckedAt"
      FROM "Website"
      WHERE "status" = 'ACTIVE' ${catFilter}
        AND (
          to_tsvector('simple', "title" || ' ' || coalesce("description", '')) @@ to_tsquery('simple', ${ts})
          OR "domain" LIKE ${like}
        )
      ORDER BY "title" ASC
      LIMIT ${LIST_CAP}`;
  },
  ["search-active"],
  { revalidate: 60, tags: [TAG] },
);
export const searchActive = (q: string, category: string) =>
  safe(async () => (await _searchActive(q.slice(0, 100), category)).map((r) => reviveDates(r, ["lastCheckedAt"])), [] as PublicSite[]);

const deletedSelect = {
  id: true,
  domain: true,
  title: true,
  description: true,
  category: true,
  lastStatusCode: true,
  lastSeenOnlineAt: true,
  lastCheckedAt: true,
  consecutiveFailures: true,
} satisfies Prisma.WebsiteSelect;
export type DeletedSite = Prisma.WebsiteGetPayload<{ select: typeof deletedSelect }>;

const _getDeleted = unstable_cache(
  async () =>
    prisma.website.findMany({
      where: { status: "DELETED" },
      select: deletedSelect,
      orderBy: { lastSeenOnlineAt: { sort: "desc", nulls: "last" } },
      take: LIST_CAP,
    }),
  ["deleted"],
  { revalidate: 120, tags: [TAG] },
);
export const getDeleted = () =>
  safe(async () => (await _getDeleted()).map((r) => reviveDates(r, ["lastSeenOnlineAt", "lastCheckedAt"])), [] as DeletedSite[]);

const detailSelect = {
  id: true,
  domain: true,
  url: true,
  title: true,
  description: true,
  category: true,
  language: true,
  status: true,
  lastCheckedAt: true,
  lastStatusCode: true,
  consecutiveFailures: true,
  lastSeenOnlineAt: true,
  discoveredAt: true,
  updatedAt: true,
} satisfies Prisma.WebsiteSelect;
export type DetailSite = Prisma.WebsiteGetPayload<{ select: typeof detailSelect }>;

const _getByDomain = unstable_cache(
  async (domain: string) =>
    prisma.website.findFirst({
      // Only public statuses — FLAGGED / PENDING_REVIEW / REJECTED return null -> 404.
      where: { domain, status: { in: ["ACTIVE", "DELETED"] } },
      select: detailSelect,
    }),
  ["by-domain"],
  { revalidate: 300, tags: [TAG] },
);
export const getByDomain = (domain: string) =>
  safe(async () => {
    const r = await _getByDomain(domain);
    return r ? reviveDates(r, ["lastCheckedAt", "lastSeenOnlineAt", "discoveredAt", "updatedAt"]) : null;
  }, null as DetailSite | null);

export async function getTopDomains(n: number): Promise<string[]> {
  return safe(
    async () =>
      (
        await prisma.website.findMany({
          where: { status: "ACTIVE" },
          select: { domain: true },
          orderBy: { updatedAt: "desc" },
          take: n,
        })
      ).map((r) => r.domain),
    [],
  );
}

export async function getSitemapRows(n: number): Promise<Array<{ domain: string; updatedAt: Date }>> {
  return safe(
    () =>
      prisma.website.findMany({
        where: { status: "ACTIVE" },
        select: { domain: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: n,
      }),
    [],
  );
}
