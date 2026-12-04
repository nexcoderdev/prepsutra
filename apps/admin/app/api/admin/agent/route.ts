import { runDiscoveryAgent, logAudit } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST() {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  try {
    await logAudit("AGENT_TRIGGERED", "AgentRun", { by: session.user.email, via: "admin" });
    const result = await runDiscoveryAgent();
    const revalidate = await revalidateWeb();
    return json({ ok: true, ...result, revalidate });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
