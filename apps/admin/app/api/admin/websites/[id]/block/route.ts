import { blockDomain, logAudit, prisma } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Block: add the domain to the Setting 'blocklist' (discovery + manual add will refuse it) AND delete the row. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  try {
    const site = await prisma.website.findUnique({ where: { id: params.id }, select: { id: true, domain: true, status: true, flagReason: true } });
    if (!site) return json({ error: "not found" }, 404);
    await blockDomain(site.domain);
    await prisma.website.delete({ where: { id: site.id } });
    await logAudit("DOMAIN_BLOCKED", "Website", {
      id: site.id,
      domain: site.domain,
      previousStatus: site.status,
      flagReason: site.flagReason,
      by: session.user.email,
    });
    const revalidate = await revalidateWeb();
    return json({ ok: true, blocked: site.domain, revalidate });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}
