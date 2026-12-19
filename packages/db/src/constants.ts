export const WEBSITE_STATUSES = ["ACTIVE", "PENDING_REVIEW", "FLAGGED", "DELETED", "REJECTED"] as const;
export type WebsiteStatus = (typeof WEBSITE_STATUSES)[number];

export const CATEGORIES = [
  "Mock Tests",
  "Hindi Grammar",
  "Current Affairs",
  "Previous Year Papers",
  "Typing",
  "Study Material",
  "YouTube",
  "Blogs",
  "Others",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const LANGUAGES = ["HINDI", "BOTH"] as const;

/** Original/paid exam-prep brands that are NEVER aggregated. */
export const DEFAULT_EXCLUSIONS: string[] = [
  "testbook.com",
  "adda247.com",
  "oliveboard.in",
  "practicemock.com",
  "gradeup.co",
  "byjusexamprep.com",
  "careerpower.in",
  "sscadda.com",
  "bankersadda.com",
  "ixambee.com",
  "guidely.in",
  "mahindraexams.com",
  "toprankers.com",
  "unacademy.com",
  "physicswallah.com",
  "vedantu.com",
  "toppr.com",
  "embibe.com",
];

/**
 * Noise: big platforms / stores / social networks / official government portals.
 * They are never aggregator targets, so discovery never saves them (not admin-editable).
 * Entries starting with "." are TLD-style suffixes.
 */
export const NOISE_DOMAINS: string[] = [
  "youtube.com",
  "youtu.be",
  "wikipedia.org",
  "facebook.com",
  "instagram.com",
  "x.com",
  "twitter.com",
  "quora.com",
  "reddit.com",
  "play.google.com",
  "apps.apple.com",
  "t.me",
  "telegram.me",
  "linkedin.com",
  "amazon.in",
  "flipkart.com",
  ".gov.in",
  ".nic.in",
];

export const SEED_QUERIES: string[] = [
  "हिंदी व्याकरण प्रतियोगी परीक्षा वेबसाइट",
  "Hindi mock test online free",
  "Hindi grammar quiz for SSC Railway Bank",
  "सरकारी परीक्षा हिंदी तैयारी वेबसाइट",
  "Hindi competitive exam study material free",
  "हिंदी साहित्य प्रैक्टिस टेस्ट",
  "Hindi typing test practice free",
  "Hindi current affairs quiz website",
  "Hindi previous year question papers",
  "Hindi exam preparation blog",
];

/** Hard cap on every list query. */
export const LIST_CAP = 200;

export const SETTING_KEYS = {
  exclusionList: "exclusionList",
  blocklist: "blocklist",
  checkIntervalHours: "checkIntervalHours",
  maxConsecutiveFailures: "maxConsecutiveFailures",
  autoApprove: "autoApprove",
} as const;

/**
 * YouTube channels watched by /api/cron/video-topics. Seeded create-only into the VideoChannel table;
 * admins add/remove channels on the admin "Video channels" page.
 * Each id below was verified on 2026-12-18 by fetching https://www.youtube.com/feeds/videos.xml?channel_id=<id>
 * and checking the feed title. TODO(admin): add more channels from the admin page (paste a UC… id).
 */
export const DEFAULT_VIDEO_CHANNELS: Array<{ channelId: string; name: string }> = [
  { channelId: "UC5H9MzrMkJ5iuN11vV2PLhA", name: "Rojgar with Ankit" },
  { channelId: "UCJByUTuic75MEcGp_sBqajQ", name: "STUDY 91" },
  { channelId: "UC9IBv9i3bTd6zKS2hlj7-Bw", name: "Parcham Classes" },
  { channelId: "UC7krt1E6XvrywJBu0ZOyq3Q", name: "Khan Global Studies" },
];
