import { NextResponse } from "next/server";
import { getOrCreateDailyMock } from "@tk/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /mock/daily → today's (IST) shared 10-question quiz. Idempotent: one quiz per day. */
export async function GET(req: Request) {
  try {
    const id = await getOrCreateDailyMock();
    if (id) return NextResponse.redirect(new URL(`/mock/m/${id}`, req.url), 307);
  } catch (err) {
    console.error("[daily]", err instanceof Error ? err.message.split("\n")[0] : err);
  }
  return NextResponse.redirect(new URL("/mock?daily=unavailable", req.url), 307);
}
