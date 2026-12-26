import { runHealthChecks } from "@tk/db";
import { json } from "@/lib/api";
import { checkCronAuth, errorMessage, revalidateSite } from "@/lib/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** GitHub Actions (every 6 h): curl -H "Authorization: Bearer $CRON_SECRET" https://tayyarix.vercel.app/api/cron/health */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  try {
    const stats = await runHealthChecks();
    const revalidate = revalidateSite();
    return json({ ok: true, stats, revalidate });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
