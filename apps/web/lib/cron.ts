import { timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { json } from "./api";

/**
 * Cron endpoints (/api/cron/*) are called by GitHub Actions with `Authorization: Bearer $CRON_SECRET`
 * (Vercel Cron sends the same header when CRON_SECRET is set). Timing-safe compare; 503 when unset.
 */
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

/** Drop the public site's cached catalog after a cron run changed data (same tags the old /api/revalidate cleared). Never throws. */
export function revalidateSite(): { ok: boolean; error?: string } {
  try {
    revalidateTag("websites");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}
