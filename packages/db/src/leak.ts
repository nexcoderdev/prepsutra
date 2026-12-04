/**
 * Leak / piracy detector — moderation only. A match never publishes the site:
 * it is saved with status FLAGGED and only an admin can see it (as plain text, no link).
 *
 * Deliberately NOT flagged: the bare word "crack" — "crack SSC CGL" is ordinary exam-prep language.
 * Only piracy-style "crack" phrases (cracked apk / crack download / crack version …) match.
 */
export interface LeakMatch {
  reason: string;
  keyword: string;
}

const BRANDS =
  "testbook|adda\\s*247|adda|unacademy|physics\\s*wallah|\\bpw\\b|oliveboard|byju'?s|vedantu|careerwill|utkarsh|drishti";

const PATTERNS: Array<{ reason: string; re: RegExp }> = [
  { reason: "leaked course", re: /\bleaked\s+(paid\s+)?(course|courses|batch|batches|videos?|notes|pdfs?)\b/i },
  { reason: "telegram leak", re: /\btelegram\b[^.\n]{0,40}\bleak(ed|s)?\b|\bleak(ed|s)?\b[^.\n]{0,40}\btelegram\b/i },
  { reason: "paid course free", re: /\bpaid\s+(course|courses|batch|batches)\s+(for\s+)?free\b/i },
  { reason: "premium course free download", re: /\bpremium\s+(course|courses|batch|batches)\s+(for\s+)?free(\s+download)?\b/i },
  { reason: "mod apk", re: /\bmod\s*-?\s*apk\b/i },
  {
    reason: "crack",
    re: /\bcrack(ed)?\s+(apk|app|version|download|software|patch)\b|\b(apk|app|software)\s+crack(ed)?\b/i,
  },
  { reason: "brand course free download", re: new RegExp(`(${BRANDS})[^.\\n]{0,60}free\\s+download|free\\s+download[^.\\n]{0,60}(${BRANDS})`, "i") },
  { reason: "brand pass/batch free", re: new RegExp(`(${BRANDS})\\s+(pass|pass\\s+pro|plus|pro|batch|course|subscription)s?\\s+(for\\s+)?free\\b`, "i") },
  { reason: "piracy", re: /\bpirat(ed|e)\b|\bpiracy\b|\bwarez\b|\btorrent\b/i },
  { reason: "leak", re: /\bleak(ed|s)?\b/i },
  { reason: "लीक", re: /लीक/ },
];

/** Returns the first matched pattern (most specific first) or null if the site looks clean. */
export function guessLeak(url: string, title: string, summary?: string | null): LeakMatch | null {
  // URL separators -> spaces so "/paid-course-free/" matches the phrase patterns.
  const urlText = (url || "").replace(/[-_/.?=&+%]+/g, " ");
  const text = `${urlText}\n${title || ""}\n${summary || ""}`;
  for (const p of PATTERNS) {
    const m = text.match(p.re);
    if (m) return { reason: p.reason, keyword: m[0].trim().slice(0, 80) };
  }
  return null;
}
