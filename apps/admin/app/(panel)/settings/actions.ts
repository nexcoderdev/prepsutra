"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SETTING_KEYS, logAudit, parseDomainList, setSetting } from "@tk/db";
import { getAdminSession } from "@/lib/auth";
import { revalidateWeb } from "@/lib/revalidate";

function clampInt(v: FormDataEntryValue | null, min: number, max: number, fallback: number): number {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export async function saveSettings(formData: FormData): Promise<void> {
  const session = await getAdminSession();
  if (!session) redirect("/login");
  const exclusionList = parseDomainList(String(formData.get("exclusionList") ?? ""));
  const checkIntervalHours = clampInt(formData.get("checkIntervalHours"), 1, 168, 6);
  const maxConsecutiveFailures = clampInt(formData.get("maxConsecutiveFailures"), 1, 20, 3);
  const autoApprove = formData.get("autoApprove") === "on";
  await Promise.all([
    setSetting(SETTING_KEYS.exclusionList, exclusionList),
    setSetting(SETTING_KEYS.checkIntervalHours, checkIntervalHours),
    setSetting(SETTING_KEYS.maxConsecutiveFailures, maxConsecutiveFailures),
    setSetting(SETTING_KEYS.autoApprove, autoApprove),
  ]);
  await logAudit("SETTINGS_UPDATED", "Setting", {
    exclusionCount: exclusionList.length,
    checkIntervalHours,
    maxConsecutiveFailures,
    autoApprove,
    by: session.user.email,
  });
  await revalidateWeb();
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}
