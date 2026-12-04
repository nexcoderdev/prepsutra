import { z } from "zod";
import { blockDomain, logAudit, normalizeDomain, unblockDomain } from "@tk/db";
import { errorMessage, json, requireAdminApi } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ domain: z.string().trim().min(3).max(253) });

async function parse(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return null;
  const domain = normalizeDomain(parsed.data.domain);
  return domain && domain.includes(".") ? domain : null;
}

/** Add a domain to the blocklist manually. */
export async function POST(req: Request) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  const domain = await parse(req);
  if (!domain) return json({ error: "valid domain required" }, 400);
  try {
    const blocklist = await blockDomain(domain);
    await logAudit("DOMAIN_BLOCKED", "Setting", { domain, by: session.user.email, via: "blocklist page" });
    return json({ ok: true, blocklist });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}

/** Unblock: discovery may save (and flag) the domain again. */
export async function DELETE(req: Request) {
  const { session, error } = await requireAdminApi();
  if (error) return error;
  const domain = await parse(req);
  if (!domain) return json({ error: "valid domain required" }, 400);
  try {
    const blocklist = await unblockDomain(domain);
    await logAudit("DOMAIN_UNBLOCKED", "Setting", { domain, by: session.user.email });
    return json({ ok: true, blocklist });
  } catch (err) {
    return json({ error: errorMessage(err) }, 500);
  }
}
