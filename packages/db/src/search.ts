import { BOT_UA } from "./site";

export interface SearchResult {
  url: string;
  title: string;
  snippet: string;
  provider: "ddg-html" | "ddg-lite" | "serper";
}

const BROWSER_UA = BOT_UA; // identify ourselves honestly on every request

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));
}

export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

/**
 * DuckDuckGo wraps results as //duckduckgo.com/l/?uddg=<encoded real url>&rut=...
 * Returns the real http(s) URL, or null for ads / internal links / garbage.
 */
export function decodeDdgUrl(href: string): string | null {
  let h = decodeEntities((href || "").trim());
  if (!h) return null;
  if (h.startsWith("//")) h = "https:" + h;
  else if (h.startsWith("/")) h = "https://duckduckgo.com" + h;
  let u: URL;
  try {
    u = new URL(h);
  } catch {
    return null;
  }
  if (/(^|\.)duckduckgo\.com$/i.test(u.hostname)) {
    if (u.pathname.startsWith("/l/")) {
      const real = u.searchParams.get("uddg");
      if (!real) return null;
      try {
        const r = new URL(real);
        return /^https?:$/.test(r.protocol) && !/(^|\.)duckduckgo\.com$/i.test(r.hostname) ? r.toString() : null;
      } catch {
        return null;
      }
    }
    return null; // y.js ads, settings, etc.
  }
  return /^https?:$/.test(u.protocol) ? u.toString() : null;
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[1] ?? m[2] ?? null) : null;
}

/** Parse html.duckduckgo.com/html results (attribute order independent). */
export function parseDdgHtml(html: string, max = 10): Omit<SearchResult, "provider">[] {
  const out: Omit<SearchResult, "provider">[] = [];
  const snippets: string[] = [];
  const snipRe = /<a[^>]*class\s*=\s*["'][^"']*result__snippet[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (let m = snipRe.exec(html); m; m = snipRe.exec(html)) snippets.push(stripTags(m[1] ?? ""));
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let i = 0;
  for (let m = linkRe.exec(html); m && out.length < max; m = linkRe.exec(html)) {
    const tag = " " + (m[1] ?? "");
    const cls = attr(tag, "class") ?? "";
    if (!/\bresult__a\b/.test(cls)) continue;
    const url = decodeDdgUrl(attr(tag, "href") ?? "");
    const snippet = snippets[i] ?? "";
    i++;
    if (!url) continue;
    out.push({ url, title: stripTags(m[2] ?? ""), snippet });
  }
  return out;
}

/** Parse lite.duckduckgo.com/lite results: <a class='result-link'> + <td class='result-snippet'>. */
export function parseDdgLite(html: string, max = 10): Omit<SearchResult, "provider">[] {
  const out: Omit<SearchResult, "provider">[] = [];
  const snippets: string[] = [];
  const snipRe = /<td[^>]*class\s*=\s*["'][^"']*result-snippet[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi;
  for (let m = snipRe.exec(html); m; m = snipRe.exec(html)) snippets.push(stripTags(m[1] ?? ""));
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let i = 0;
  for (let m = linkRe.exec(html); m && out.length < max; m = linkRe.exec(html)) {
    const tag = " " + (m[1] ?? "");
    const cls = attr(tag, "class") ?? "";
    if (!/\bresult-link\b/.test(cls)) continue;
    const url = decodeDdgUrl(attr(tag, "href") ?? "");
    const snippet = snippets[i] ?? "";
    i++;
    if (!url) continue;
    out.push({ url, title: stripTags(m[2] ?? ""), snippet });
  }
  return out;
}

async function fetchText(url: string, init: RequestInit, timeoutMs: number): Promise<{ status: number; text: string }> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  return { status: res.status, text: await res.text() };
}

export async function searchDuckDuckGoHtml(query: string): Promise<SearchResult[]> {
  const { status, text } = await fetchText(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kl=in-en`,
    { headers: { "User-Agent": BROWSER_UA, Accept: "text/html", "Accept-Language": "hi-IN,hi;q=0.9,en;q=0.8" } },
    12_000,
  );
  if (status !== 200) throw new Error(`ddg-html HTTP ${status}`);
  return parseDdgHtml(text).map((r) => ({ ...r, provider: "ddg-html" as const }));
}

export async function searchDuckDuckGoLite(query: string): Promise<SearchResult[]> {
  const body = new URLSearchParams({ q: query, kl: "in-en" }).toString();
  const { status, text } = await fetchText(
    "https://lite.duckduckgo.com/lite/",
    {
      method: "POST",
      body,
      headers: {
        "User-Agent": BROWSER_UA,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "text/html",
        "Accept-Language": "hi-IN,hi;q=0.9,en;q=0.8",
      },
    },
    12_000,
  );
  if (status !== 200) throw new Error(`ddg-lite HTTP ${status}`);
  return parseDdgLite(text).map((r) => ({ ...r, provider: "ddg-lite" as const }));
}

export async function searchSerper(query: string, apiKey: string): Promise<SearchResult[]> {
  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: { "X-API-KEY": apiKey, "Content-Type": "application/json", "User-Agent": BROWSER_UA },
    body: JSON.stringify({ q: query, gl: "in", hl: "hi", num: 10 }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`serper HTTP ${res.status}`);
  const json = (await res.json()) as { organic?: Array<{ link?: string; title?: string; snippet?: string }> };
  return (json.organic ?? [])
    .filter((o): o is { link: string; title?: string; snippet?: string } => typeof o.link === "string")
    .slice(0, 10)
    .map((o) => ({ url: o.link, title: o.title ?? "", snippet: o.snippet ?? "", provider: "serper" as const }));
}

/**
 * DDG html -> DDG lite -> Serper (only if SERPER_API_KEY is set).
 * DDG frequently blocks datacenter IPs (Vercel / GitHub runners) with HTTP 202/403 or an empty page,
 * so an empty result also triggers the next provider.
 */
export async function searchWeb(query: string): Promise<{ results: SearchResult[]; provider: string | null; errors: string[] }> {
  const errors: string[] = [];
  const providers: Array<[string, () => Promise<SearchResult[]>]> = [
    ["ddg-html", () => searchDuckDuckGoHtml(query)],
    ["ddg-lite", () => searchDuckDuckGoLite(query)],
  ];
  const serperKey = process.env.SERPER_API_KEY?.trim();
  if (serperKey) providers.push(["serper", () => searchSerper(query, serperKey)]);
  for (const [name, run] of providers) {
    try {
      const results = await run();
      if (results.length > 0) return { results, provider: name, errors };
      errors.push(`${name}: 0 results`);
    } catch (err) {
      errors.push(`${name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return { results: [], provider: null, errors };
}
