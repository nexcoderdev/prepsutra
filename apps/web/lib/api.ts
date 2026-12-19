import { NextResponse } from "next/server";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function errMsg(err: unknown): string {
  const m = err instanceof Error ? err.message : String(err);
  return m.split("\n")[0]!.slice(0, 200);
}

/** Read a JSON body or a classic form post (no-JS fallback). */
export async function readBody(req: Request): Promise<{ data: Record<string, unknown>; isForm: boolean }> {
  const ct = req.headers.get("content-type") ?? "";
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
