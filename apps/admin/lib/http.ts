import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminSession } from "./auth";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function requireAdminApi() {
  const session = await getAdminSession();
  return session ? { session, error: null } : { session: null, error: json({ error: "unauthorized" }, 401) };
}

export function checkCronAuth(header: string | null): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return json({ error: "CRON_SECRET not configured" }, 503);
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header ?? "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ error: "unauthorized" }, 401);
  return null;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
