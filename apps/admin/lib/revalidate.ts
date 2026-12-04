/**
 * Tell the public web app to drop its cache after an admin write.
 * POST {WEB_URL}/api/revalidate with header x-revalidate-secret. Never throws.
 */
export async function revalidateWeb(): Promise<{ ok: boolean; error?: string }> {
  const base = (process.env.WEB_URL || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, "");
  const secret = process.env.REVALIDATE_SECRET;
  if (!base || !secret) return { ok: false, error: "WEB_URL / REVALIDATE_SECRET not configured" };
  try {
    const res = await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    return res.ok ? { ok: true } : { ok: false, error: `web revalidate HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
