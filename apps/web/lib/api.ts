import { NextResponse } from "next/server";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function errMsg(err: unknown): string {
  const m = err instanceof Error ? err.message : String(err);
  return m.split("\n")[0]!.slice(0, 200);
}

export const ID_RE = /^[a-z0-9]{8,40}$/i;
export const ANON_RE = /^[a-zA-Z0-9_-]{1,64}$/;

/** True when the declared body size is over `max` bytes (cheap first check before parsing). */
export function tooLarge(req: Request, max: number): boolean {
  const n = Number(req.headers.get("content-length") ?? "0");
  return Number.isFinite(n) && n > max;
}

/** Parse a JSON object body with a hard size cap (the stream is read as text, so a missing content-length is still capped). */
export async function readJson(req: Request, max = 16_384): Promise<{ data: Record<string, unknown> } | { error: NextResponse }> {
  if (tooLarge(req, max)) return { error: json({ error: "request too large" }, 413) };
  const text = await req.text().catch(() => "");
  if (text.length > max) return { error: json({ error: "request too large" }, 413) };
  try {
    const d = JSON.parse(text) as unknown;
    if (!d || typeof d !== "object" || Array.isArray(d)) return { error: json({ error: "invalid JSON" }, 400) };
    return { data: d as Record<string, unknown> };
  } catch {
    return { error: json({ error: "invalid JSON" }, 400) };
  }
}

/** Read a JSON body or a classic form post (no-JS fallback). Bodies over `max` bytes are ignored. */
export async function readBody(req: Request, max = 262_144): Promise<{ data: Record<string, unknown>; isForm: boolean }> {
  const ct = req.headers.get("content-type") ?? "";
  if (tooLarge(req, max)) return { data: {}, isForm: !ct.includes("application/json") };
  if (ct.includes("application/json")) {
    try {
      const d = (await req.json()) as unknown;
      return { data: d && typeof d === "object" ? (d as Record<string, unknown>) : {}, isForm: false };
    } catch {
      return { data: {}, isForm: false };
    }
  }
  const fd = await req.formData().catch(() => null);
  const data: Record<string, unknown> = {};
  fd?.forEach((v, k) => {
    data[k] = typeof v === "string" ? v : "";
  });
  return { data, isForm: true };
}
