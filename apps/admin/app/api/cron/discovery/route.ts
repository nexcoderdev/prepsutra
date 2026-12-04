import { runDiscoveryAgent } from "@tk/db";
import { checkCronAuth, errorMessage, json } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** GitHub Actions (daily 03:30 UTC): curl -H "Authorization: Bearer $CRON_SECRET" https://<admin>/api/cron/discovery */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  try {
    const result = await runDiscoveryAgent();
    const revalidate = await revalidateWeb();
    return json({ ok: true, ...result, revalidate });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
