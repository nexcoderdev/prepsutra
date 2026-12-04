import { runHealthChecks, logAudit } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST() {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  try {
    await logAudit("HEALTH_TRIGGERED", "Website", { by: session.user.email, via: "admin" });
    const stats = await runHealthChecks();
    const revalidate = await revalidateWeb();
    return json({ ok: true, stats, revalidate });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
