import { NOISE_DOMAINS } from "./constants";

/**
 * Normalise anything URL-ish to a bare lowercase hostname:
 * strips protocol, credentials, port, path, query, trailing dot and a leading "www.".
 */
export function normalizeDomain(input: string): string {
  let s = (input || "").trim().toLowerCase();
  if (!s) return "";
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^\/\//, "");
  s = s.split(/[/?#]/)[0] ?? "";
  s = s.replace(/^[^@]*@/, "");
  s = s.replace(/:\d+$/, "");
  s = s.replace(/\.+$/, "");
  s = s.replace(/^www\d*\./, "");
  return s;
}

/** True if `domain` equals or is a subdomain of any entry. Entries starting with "." match as suffixes. */
export function matchesDomainList(domain: string, list: readonly string[]): string | null {
  const d = normalizeDomain(domain);
  if (!d) return null;
  for (const raw of list) {
    const entry = raw.trim().toLowerCase();
    if (!entry) continue;
    if (entry.startsWith(".")) {
      if (d.endsWith(entry)) return entry;
      continue;
    }
    const ex = normalizeDomain(entry);
    if (!ex) continue;
    if (d === ex || d.endsWith("." + ex)) return ex;
  }
  return null;
}

export function isExcluded(domain: string, exclusionList: readonly string[]): boolean {
  return matchesDomainList(domain, exclusionList) !== null;
}

export function isNoise(domain: string): boolean {
  return matchesDomainList(domain, NOISE_DOMAINS) !== null;
}

/** Blocklist = domains an admin explicitly blocked from the Flagged page / Blocklist page. */
export function isBlocked(domain: string, blocklist: readonly string[]): boolean {
  return matchesDomainList(domain, blocklist) !== null;
}

/** Returns a new, sorted, de-duplicated blocklist containing `domain`. */
export function addToBlocklist(blocklist: readonly string[], domain: string): string[] {
  const d = normalizeDomain(domain);
  const set = new Set(blocklist.map(normalizeDomain).filter(Boolean));
  if (d) set.add(d);
  return Array.from(set).sort();
}

/** Returns a new blocklist without `domain` (exact match after normalisation). */
export function removeFromBlocklist(blocklist: readonly string[], domain: string): string[] {
  const d = normalizeDomain(domain);
  return Array.from(new Set(blocklist.map(normalizeDomain).filter((x) => x && x !== d))).sort();
}

/** Parse a comma/newline separated textarea into normalised domains. */
export function parseDomainList(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(/[\s,]+/)
        .map(normalizeDomain)
        .filter(Boolean),
    ),
  ).sort();
}

export type RejectReason = "excluded" | "noise" | "blocked" | null;

/** Single gate used by discovery AND by manual add. */
export function rejectReason(domain: string, exclusionList: readonly string[], blocklist: readonly string[]): RejectReason {
  if (isExcluded(domain, exclusionList)) return "excluded";
  if (isNoise(domain)) return "noise";
  if (isBlocked(domain, blocklist)) return "blocked";
  return null;
}
