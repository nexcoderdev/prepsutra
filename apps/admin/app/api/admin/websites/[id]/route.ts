import { logAudit, prisma } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Delete the row ONLY. The domain is NOT blocklisted, so discovery may find (and flag) it again. */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  try {
    const site = await prisma.website.findUnique({ where: { id: params.id }, select: { id: true, domain: true, status: true } });
    if (!site) return json({ error: "not found" }, 404);
    await prisma.website.delete({ where: { id: site.id } });
    await logAudit("WEBSITE_DELETED", "Website", { id: site.id, domain: site.domain, previousStatus: site.status, by: session.user.email });
    const revalidate = await revalidateWeb();
    return json({ ok: true, deleted: site.domain, revalidate });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}
