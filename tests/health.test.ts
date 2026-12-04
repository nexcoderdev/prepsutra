import { describe, expect, it } from "vitest";
import { computeHealthUpdate, isOnlineStatus } from "@tk/db/pure";

const now = new Date("2026-01-01T00:00:00Z");
const FAIL = { ok: false, status: 404 };
const TIMEOUT = { ok: false, status: null };
const OK = { ok: true, status: 200 };

describe("computeHealthUpdate", () => {
  it("ACTIVE stays ACTIVE below the failure threshold", () => {
    const u1 = computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 0 }, FAIL, 3, now);
    expect(u1).toMatchObject({ status: "ACTIVE", consecutiveFailures: 1, lastStatusCode: 404, transition: "none" });
    const u2 = computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 1 }, TIMEOUT, 3, now);
    expect(u2).toMatchObject({ status: "ACTIVE", consecutiveFailures: 2, lastStatusCode: null, transition: "none" });
    expect(u2.lastSeenOnlineAt).toBeUndefined();
  });

  it("ACTIVE -> DELETED on the 3rd consecutive failure", () => {
    const u = computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 2 }, FAIL, 3, now);
    expect(u).toMatchObject({ status: "DELETED", consecutiveFailures: 3, transition: "died" });
  });

  it("walks ACTIVE -> DELETED over three failed runs", () => {
    let site = { status: "ACTIVE", consecutiveFailures: 0 };
    const statuses: string[] = [];
    for (let i = 0; i < 3; i++) {
      const u = computeHealthUpdate(site, FAIL, 3, now);
      site = { status: String(u.status), consecutiveFailures: u.consecutiveFailures };
      statuses.push(site.status);
    }
    expect(statuses).toEqual(["ACTIVE", "ACTIVE", "DELETED"]);
  });

  it("an already-DELETED site failing again is not a new death", () => {
    const u = computeHealthUpdate({ status: "DELETED", consecutiveFailures: 3 }, FAIL, 3, now);
    expect(u).toMatchObject({ status: "DELETED", consecutiveFailures: 4, transition: "none" });
  });

  it("DELETED -> ACTIVE on success (recovered), failures reset", () => {
    const u = computeHealthUpdate({ status: "DELETED", consecutiveFailures: 5 }, OK, 3, now);
    expect(u).toMatchObject({ status: "ACTIVE", consecutiveFailures: 0, transition: "recovered", lastStatusCode: 200 });
    expect(u.lastSeenOnlineAt).toEqual(now);
  });

  it("success on an ACTIVE site resets failures without a transition", () => {
    const u = computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 2 }, OK, 3, now);
    expect(u).toMatchObject({ status: "ACTIVE", consecutiveFailures: 0, transition: "none" });
  });

  it("always sets lastCheckedAt", () => {
    expect(computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 0 }, OK, 3, now).lastCheckedAt).toEqual(now);
    expect(computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 0 }, FAIL, 3, now).lastCheckedAt).toEqual(now);
  });

  it("respects a custom threshold (and treats <1 as 1)", () => {
    expect(computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 0 }, FAIL, 1, now).status).toBe("DELETED");
    expect(computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 0 }, FAIL, 0, now).status).toBe("DELETED");
    expect(computeHealthUpdate({ status: "ACTIVE", consecutiveFailures: 3 }, FAIL, 5, now).status).toBe("ACTIVE");
  });
});

describe("isOnlineStatus", () => {
  it("2xx/3xx and bot-blocking codes count as online", () => {
    for (const s of [200, 204, 301, 302, 304, 401, 403, 429]) expect(isOnlineStatus(s)).toBe(true);
  });
  it("other 4xx/5xx count as offline", () => {
    for (const s of [400, 404, 410, 500, 502, 503]) expect(isOnlineStatus(s)).toBe(false);
  });
});
