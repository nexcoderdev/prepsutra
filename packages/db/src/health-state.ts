import type { WebsiteStatus } from "./constants";

export interface PingResult {
  ok: boolean;
  /** HTTP status, or null when there was no response (timeout / DNS / TLS). */
  status: number | null;
}

export interface HealthSnapshot {
  status: string;
  consecutiveFailures: number;
}

export interface HealthUpdate {
  status: WebsiteStatus | string;
  consecutiveFailures: number;
  lastStatusCode: number | null;
  lastCheckedAt: Date;
  lastSeenOnlineAt?: Date;
  transition: "recovered" | "died" | "none";
}

/**
 * Pure state machine (unit-tested):
 *  - success  -> ACTIVE, failures = 0, lastSeenOnlineAt = now   (DELETED -> ACTIVE = "recovered")
 *  - failure  -> failures + 1; when failures >= maxFailures -> DELETED ("died"); below threshold status unchanged
 *  - lastCheckedAt is always set
 */
export function computeHealthUpdate(site: HealthSnapshot, result: PingResult, maxFailures: number, now: Date = new Date()): HealthUpdate {
  if (result.ok) {
    return {
      status: "ACTIVE",
      consecutiveFailures: 0,
      lastStatusCode: result.status,
      lastCheckedAt: now,
      lastSeenOnlineAt: now,
      transition: site.status === "DELETED" ? "recovered" : "none",
    };
  }
  const failures = site.consecutiveFailures + 1;
  const dead = failures >= Math.max(1, maxFailures);
  return {
    status: dead ? "DELETED" : site.status,
    consecutiveFailures: failures,
    lastStatusCode: result.status,
    lastCheckedAt: now,
    transition: dead && site.status !== "DELETED" ? "died" : "none",
  };
}

/**
 * A response counts as "online" when the server answered with < 400, or with 401/403/429
 * (the site exists but blocks bots / rate-limits — common behind Cloudflare).
 */
export function isOnlineStatus(status: number): boolean {
  return (status >= 200 && status < 400) || status === 401 || status === 403 || status === 429;
}
