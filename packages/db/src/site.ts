/** Single place to rename the site. Override with NEXT_PUBLIC_SITE_NAME. */
export const SITE_NAME: string = process.env.NEXT_PUBLIC_SITE_NAME || "Taiyari Kosh (तैयारी कोश)";

/** Short form used in tight spaces (text before the first " (" of SITE_NAME). */
export const SITE_SHORT_NAME: string = SITE_NAME.split(" (")[0] || SITE_NAME;

/** Public site base URL, without trailing slash. */
export const SITE_URL: string = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** Identifies our bot on every outbound request. */
export const BOT_UA = `Mozilla/5.0 (compatible; TaiyariKoshBot/1.0; +${SITE_URL})`;
export const HEALTH_UA = `Mozilla/5.0 (compatible; TaiyariKoshHealthBot/1.0; +${SITE_URL})`;
