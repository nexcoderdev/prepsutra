import { z } from "zod";
import { CATEGORIES, WEBSITE_STATUSES, getSettings, logAudit, prisma, rejectReason } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  status: z.enum(WEBSITE_STATUSES),
  category: z.enum(CATEGORIES).optional(),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "body must be { status, category? } with valid values" }, 400);
  try {
    const site = await prisma.website.findUnique({ where: { id: params.id }, select: { id: true, domain: true, status: true, category: true } });
    if (!site) return json({ error: "not found" }, 404);
    if (parsed.data.status === "ACTIVE") {
      // Originals / noise / blocked domains can never be published, even manually.
      const settings = await getSettings();
      const reason = rejectReason(site.domain, settings.exclusionList, settings.blocklist);
      if (reason) return json({ error: `Cannot publish ${site.domain}: ${reason}` }, 422);
    }
    const updated = await prisma.website.update({
      where: { id: site.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.category ? { category: parsed.data.category } : {}),
        // Approving clears the flag reason and resets the failure counter.
        ...(parsed.data.status === "ACTIVE" ? { flagReason: null, consecutiveFailures: 0 } : {}),
      },
      select: { id: true, domain: true, status: true, category: true },
    });
    await logAudit("WEBSITE_STATUS_CHANGED", "Website", {
      id: site.id,
      domain: site.domain,
      from: { status: site.status, category: site.category },
      to: { status: updated.status, category: updated.category },
      by: session.user.email,
    });
    const revalidate = await revalidateWeb();
    return json({ ok: true, site: updated, revalidate });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}
