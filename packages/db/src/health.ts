import { prisma } from "./client";
import { getSettings } from "./settings";
import { computeHealthUpdate, isOnlineStatus, type PingResult } from "./health-state";
import { HEALTH_UA } from "./site";
import { logAudit } from "./audit";

export { computeHealthUpdate } from "./health-state";

const CHUNK = Math.max(1, Number.parseInt(process.env.HEALTH_CONCURRENCY ?? "5", 10) || 5);
const TIMEOUT_MS = 8_000;
const CHUNK_GAP_MS = 500;
const MAX_SITES_PER_RUN = 500;
/** Leave headroom under maxDuration = 300 s; unchecked sites are picked up next run (oldest first). */
const TIME_BUDGET_MS = 270_000;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function tryFetch(url: string, method: "HEAD" | "GET"): Promise<number | null> {
  try {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      headers: { "User-Agent": HEALTH_UA, Accept: "text/html,*/*;q=0.8" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    // Don't download bodies on GET fallback.
    res.body?.cancel().catch(() => undefined);
    return res.status;
  } catch {
    return null;
  }
}

/** HEAD first; on network failure, 405, or any non-online status retry with GET. */
export async function pingSite(url: string): Promise<PingResult> {
  const head = await tryFetch(url, "HEAD");
  if (head !== null && isOnlineStatus(head) && head !== 405) return { ok: true, status: head };
  const get = await tryFetch(url, "GET");
  if (get !== null) return { ok: isOnlineStatus(get), status: get };
  return { ok: false, status: head };
}

type SiteRow = { id: string; url: string; domain: string; status: string; consecutiveFailures: number };

async function applyResult(site: SiteRow, result: PingResult, maxFailures: number) {
  const u = computeHealthUpdate(site, result, maxFailures);
  await prisma.website.update({
    where: { id: site.id },
    data: {
      status: u.status,
      consecutiveFailures: u.consecutiveFailures,
      lastStatusCode: u.lastStatusCode,
      lastCheckedAt: u.lastCheckedAt,
      ...(u.lastSeenOnlineAt ? { lastSeenOnlineAt: u.lastSeenOnlineAt } : {}),
    },
  });
  if (u.transition !== "none") {
    await logAudit(u.transition === "died" ? "SITE_DIED" : "SITE_RECOVERED", "Website", {
      id: site.id,
      domain: site.domain,
      statusCode: u.lastStatusCode,
    });
  }
  return u;
}

export interface HealthStats {
  checked: number;
  online: number;
  failed: number;
  died: number;
  recovered: number;
  remaining: number;
  durationMs: number;
}

export async function runHealthChecks(): Promise<HealthStats> {
  const started = Date.now();
  const settings = await getSettings();
  const cutoff = new Date(Date.now() - settings.checkIntervalHours * 3_600_000);
  const where = {
    status: { in: ["ACTIVE", "DELETED"] },
    OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: cutoff } }],
  };
  const sites = await prisma.website.findMany({
    where,
    select: { id: true, url: true, domain: true, status: true, consecutiveFailures: true },
    orderBy: [{ lastCheckedAt: { sort: "asc", nulls: "first" } }],
    take: MAX_SITES_PER_RUN,
  });

  const stats: HealthStats = { checked: 0, online: 0, failed: 0, died: 0, recovered: 0, remaining: 0, durationMs: 0 };
  for (let i = 0; i < sites.length; i += CHUNK) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const group = sites.slice(i, i + CHUNK);
    const settled = await Promise.allSettled(
      group.map(async (site) => applyResult(site, await pingSite(site.url), settings.maxConsecutiveFailures)),
    );
    for (const s of settled) {
      stats.checked++;
      if (s.status === "rejected") {
        stats.failed++;
        continue;
      }
      if (s.value.lastSeenOnlineAt) stats.online++;
      else stats.failed++;
      if (s.value.transition === "died") stats.died++;
      if (s.value.transition === "recovered") stats.recovered++;
    }
    if (i + CHUNK < sites.length) await sleep(CHUNK_GAP_MS);
  }
  stats.remaining = await prisma.website.count({ where });
  stats.durationMs = Date.now() - started;
  await logAudit("HEALTH_RUN", "Website", { ...stats });
  return stats;
}

/** Manual single-site check from the admin table. */
export async function checkOne(websiteId: string) {
  const [settings, site] = await Promise.all([
    getSettings(),
    prisma.website.findUnique({
      where: { id: websiteId },
      select: { id: true, url: true, domain: true, status: true, consecutiveFailures: true },
    }),
  ]);
  if (!site) return null;
  const result = await pingSite(site.url);
  // Manual checks only drive the ACTIVE/DELETED machine; other statuses just record the result.
  if (site.status === "ACTIVE" || site.status === "DELETED") {
    const u = await applyResult(site, result, settings.maxConsecutiveFailures);
    return { domain: site.domain, ...result, status: u.status, httpStatus: result.status };
  }
  await prisma.website.update({
    where: { id: site.id },
    data: {
      lastCheckedAt: new Date(),
      lastStatusCode: result.status,
      ...(result.ok ? { lastSeenOnlineAt: new Date() } : {}),
    },
  });
  return { domain: site.domain, ...result, status: site.status, httpStatus: result.status };
}
