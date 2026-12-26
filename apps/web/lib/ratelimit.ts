/**
 * Small fixed-window rate limiter keyed by client IP + route. In-memory per server instance: on Vercel each warm
 * lambda keeps its own window, so this stops bursts and scripted abuse from one client without a DB write per request.
 * (A shared store such as Upstash/Vercel KV would make it global; not needed for the current traffic.)
 */
import { NextResponse } from "next/server";

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  const ip = (xff ? xff.split(",")[0] : req.headers.get("x-real-ip")) ?? "";
  return ip.trim().slice(0, 64) || "unknown";
}

/** Returns a 429 response when `key` exceeded `limit` requests in the current `windowMs`, else null. */
export function rateLimit(req: Request, route: string, limit: number, windowMs = 60_000): NextResponse | null {
  const now = Date.now();
  if (now - lastSweep > 60_000 || buckets.size > 5000) {
    lastSweep = now;
    for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
  }
  const key = `${route}|${clientIp(req)}`;
  let b = buckets.get(key);
  if (!b || b.reset <= now) {
    b = { count: 0, reset: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  if (b.count <= limit) return null;
  const retry = Math.max(1, Math.ceil((b.reset - now) / 1000));
  return NextResponse.json(
    { error: "too many requests, please slow down" },
    { status: 429, headers: { "Retry-After": String(retry), "Cache-Control": "no-store" } },
  );
}

/** Test hook. */
export function _resetRateLimits() {
  buckets.clear();
}
