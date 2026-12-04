import { checkOne, logAudit } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  try {
    const result = await checkOne(params.id);
    if (!result) return json({ error: "not found" }, 404);
    await logAudit("WEBSITE_CHECKED", "Website", { id: params.id, ...result, by: session.user.email });
    const revalidate = await revalidateWeb();
    return json({ ok: true, result, revalidate });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}
