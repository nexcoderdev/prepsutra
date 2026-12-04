import { Prisma } from "@prisma/client";
import { prisma } from "./client";
import { DEFAULT_EXCLUSIONS, SETTING_KEYS } from "./constants";
import { addToBlocklist, normalizeDomain, removeFromBlocklist } from "./exclusion";

export interface AppSettings {
  exclusionList: string[];
  blocklist: string[];
  checkIntervalHours: number;
  maxConsecutiveFailures: number;
  autoApprove: boolean;
}

function envInt(name: string, fallback: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function envBool(name: string, fallback: boolean): boolean {
  const v = (process.env[name] ?? "").trim().toLowerCase();
  if (v === "true" || v === "1" || v === "yes") return true;
  if (v === "false" || v === "0" || v === "no") return false;
  return fallback;
}

/** Defaults when no DB row exists yet: env -> hard default. Auto-approve is ON by default. */
export function defaultSettings(): AppSettings {
  return {
    exclusionList: [...DEFAULT_EXCLUSIONS],
    blocklist: [],
    checkIntervalHours: envInt("CHECK_INTERVAL_HOURS", 6),
    maxConsecutiveFailures: envInt("MAX_CONSECUTIVE_FAILURES", 3),
    autoApprove: envBool("AUTO_APPROVE", true),
  };
}

function asStringArray(v: unknown): string[] | null {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map(normalizeDomain).filter(Boolean) : null;
}

export async function getSettings(): Promise<AppSettings> {
  const rows = await prisma.setting.findMany();
  const s = defaultSettings();
  for (const row of rows) {
    const v = row.value as unknown;
    switch (row.key) {
      case SETTING_KEYS.exclusionList: {
        const arr = asStringArray(v);
        if (arr) s.exclusionList = arr;
        break;
      }
      case SETTING_KEYS.blocklist: {
        const arr = asStringArray(v);
        if (arr) s.blocklist = arr;
        break;
      }
      case SETTING_KEYS.checkIntervalHours:
        if (typeof v === "number" && v > 0) s.checkIntervalHours = v;
        break;
      case SETTING_KEYS.maxConsecutiveFailures:
        if (typeof v === "number" && v > 0) s.maxConsecutiveFailures = Math.round(v);
        break;
      case SETTING_KEYS.autoApprove:
        if (typeof v === "boolean") s.autoApprove = v;
        break;
    }
  }
  return s;
}

export async function setSetting(key: string, value: Prisma.InputJsonValue): Promise<void> {
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

export async function getBlocklist(): Promise<string[]> {
  const row = await prisma.setting.findUnique({ where: { key: SETTING_KEYS.blocklist } });
  return asStringArray(row?.value as unknown) ?? [];
}

export async function blockDomain(domain: string): Promise<string[]> {
  const next = addToBlocklist(await getBlocklist(), domain);
  await setSetting(SETTING_KEYS.blocklist, next);
  return next;
}

export async function unblockDomain(domain: string): Promise<string[]> {
  const next = removeFromBlocklist(await getBlocklist(), domain);
  await setSetting(SETTING_KEYS.blocklist, next);
  return next;
}
