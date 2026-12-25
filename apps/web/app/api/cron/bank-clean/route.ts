import { cleanBank } from "@tk/db";
import { json } from "@/lib/api";
import { checkCronAuth, errorMessage } from "@/lib/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * curl -H "Authorization: Bearer $CRON_SECRET" "https://tayyarix.vercel.app/api/cron/bank-clean"
 * Hides AI / trending / sample questions that need a figure or image, look truncated, or have unbalanced math,
 * and repairs fixable text (literal "\n", lost line breaks in syllogisms, mangled LaTeX). Also runs inside mock-topup.
 */
export async function GET(req: Request) {
  const denied = checkCronAuth(req.headers.get("authorization"));
  if (denied) return denied;
  try {
    const stats = await cleanBank({ budgetMs: 240_000 });
    return json({ ok: true, stats });
  } catch (err) {
    return json({ ok: false, error: errorMessage(err) }, 500);
  }
}
