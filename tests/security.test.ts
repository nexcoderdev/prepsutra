import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { _resetRateLimits, rateLimit } from "../apps/web/lib/ratelimit";

const require = createRequire(import.meta.url);

describe("rate limiting", () => {
  it("returns 429 with Retry-After once the window is exhausted", () => {
    _resetRateLimits();
    const req = new Request("http://x/api", { headers: { "x-forwarded-for": "1.2.3.4" } });
    for (let i = 0; i < 3; i++) expect(rateLimit(req, "t", 3)).toBeNull();
    const r = rateLimit(req, "t", 3);
    expect(r?.status).toBe(429);
    expect(Number(r?.headers.get("retry-after"))).toBeGreaterThan(0);
    // other clients are unaffected
    expect(rateLimit(new Request("http://x/api", { headers: { "x-forwarded-for": "5.6.7.8" } }), "t", 3)).toBeNull();
  });
});

describe("answer key never reaches the test screen", () => {
  it("publicQuestionSelect has no answer / explanation fields", async () => {
    const { publicQuestionSelect } = await import("../packages/db/src/mockbank");
    const keys = Object.keys(publicQuestionSelect);
    for (const k of ["answerIndex", "explanationEn", "explanationHi", "conceptEn", "shortcutEn", "wrongReasonsEn", "wrongReasonsHi"]) expect(keys).not.toContain(k);
  });
});

describe("security headers", () => {
  for (const app of ["web", "admin"]) {
    it(`${app}: CSP, HSTS, DENY framing, nosniff, no powered-by, no browser source maps`, async () => {
      const cfg = require(`../apps/${app}/next.config.js`);
      expect(cfg.poweredByHeader).toBe(false);
      expect(cfg.productionBrowserSourceMaps).toBe(false);
      const [{ headers }] = await cfg.headers();
      const h = Object.fromEntries(headers.map((x: { key: string; value: string }) => [x.key.toLowerCase(), x.value]));
      expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(h["content-security-policy"]).toContain("object-src 'none'");
      expect(h["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
      expect(h["x-frame-options"]).toBe("DENY");
      expect(h["x-content-type-options"]).toBe("nosniff");
      expect(h["referrer-policy"]).toBeTruthy();
      expect(h["permissions-policy"]).toContain("camera=()");
    });
  }
});
