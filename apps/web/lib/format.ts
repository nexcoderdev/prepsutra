const dateFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return Number.isNaN(date.getTime()) ? "—" : dateFmt.format(date);
}

export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return Number.isNaN(date.getTime()) ? "—" : `${dateTimeFmt.format(date)} IST`;
}

export function reasonLabel(code: number | null | undefined): string {
  if (code === null || code === undefined) return "No response (timeout / DNS)";
  if (code === 404) return "404 Not Found";
  if (code === 410) return "410 Gone";
  if (code >= 500) return `${code} Server error`;
  return `HTTP ${code}`;
}

export const CATEGORY_EMOJI: Record<string, string> = {
  "Mock Tests": "📝",
  "Hindi Grammar": "📖",
  "Current Affairs": "📰",
  "Previous Year Papers": "📄",
  Typing: "⌨️",
  "Study Material": "📚",
  YouTube: "▶️",
  Blogs: "✍️",
  Others: "🔗",
};
