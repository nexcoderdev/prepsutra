import { z } from "zod";
import { CATEGORIES, detectLang, getSettings, guessCategory, guessLeak, logAudit, normalizeDomain, prisma, rejectReason } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";
import { revalidateWeb } from "@/lib/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  url: z.string().trim().min(4).max(500),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(300).optional().default(""),
  category: z.enum(CATEGORIES).optional(),
});

/** Manual add. Same gate as discovery: exclusion + noise + blocklist, then leak check (-> FLAGGED). */
export async function POST(req: Request) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues.map((i) => i.message).join("; ") }, 400);
  const { title, description } = parsed.data;
  const url = /^https?:\/\//i.test(parsed.data.url) ? parsed.data.url : `https://${parsed.data.url}`;
  const domain = normalizeDomain(url);
  if (!domain || !domain.includes(".")) return json({ error: "Invalid URL" }, 400);
  try {
    const settings = await getSettings();
    const reason = rejectReason(domain, settings.exclusionList, settings.blocklist);
    if (reason) return json({ error: `Refused: ${domain} is ${reason === "noise" ? "a non-aggregator/noise domain" : reason}` }, 422);
    const exists = await prisma.website.findUnique({ where: { domain }, select: { id: true } });
    if (exists) return json({ error: `${domain} already exists` }, 409);
    const leak = guessLeak(url, title, description);
    const site = await prisma.website.create({
      data: {
        domain,
        url: `https://${domain}/`,
        title,
        description: description || null,
        category: parsed.data.category ?? guessCategory(title, description),
        language: detectLang(`${title} ${description}`),
        status: leak ? "FLAGGED" : "ACTIVE",
        flagReason: leak ? `${leak.reason}: "${leak.keyword}"` : null,
        sourceQuery: "manual",
        metadata: { manual: true },
      },
      select: { id: true, domain: true, status: true },
    });
    await logAudit("WEBSITE_ADDED", "Website", { id: site.id, domain, status: site.status, by: session.user.email });
    const revalidate = await revalidateWeb();
    return json({ ok: true, site, revalidate });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}
