import { Prisma } from "@prisma/client";
import { prisma } from "./client";
import { LIST_CAP, SEED_QUERIES } from "./constants";
import { normalizeDomain, rejectReason } from "./exclusion";
import { guessLeak } from "./leak";
import { detectLang, guessCategory } from "./category";
import { getSettings } from "./settings";
import { searchWeb, type SearchResult } from "./search";
import { BOT_UA } from "./site";
import { logAudit } from "./audit";

export { guessCategory, detectLang } from "./category";

const SEARCH_BATCH = 3;
const SEARCH_GAP_MS = 1_500;
const ENRICH_CONCURRENCY = 4;
const MAX_ENRICH = 80;
/** Stop enriching (fall back to search snippets) after this long so we stay well under maxDuration = 300 s. */
const TIME_BUDGET_MS = 240_000;

export interface AgentStats {
  queries: number;
  searchProviders: Record<string, number>;
  searchErrors: string[];
  candidates: number;
  discovered: number;
  published: number;
  pendingReview: number;
  flagged: number;
  skippedExcluded: number;
  skippedNoise: number;
  skippedBlocked: number;
  skippedDupes: number;
  enrichedViaJina: number;
  durationMs: number;
}

export interface Candidate {
  domain: string;
  url: string;
  title: string;
  snippet: string;
  sourceQuery: string;
}

export interface EnrichedSite extends Candidate {
  description: string;
  category: string;
  language: "HINDI" | "BOTH";
  viaJina: boolean;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function homeUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}/`;
  } catch {
    return url;
  }
}

/** Strip markdown so the stored 300-char summary is plain text. */
export function summarize(markdown: string, max = 300): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[#>*_`|~=-]{1,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

/** Jina Reader (free, keyless 20 req/min). Returns null on any failure. */
async function readWithJina(url: string): Promise<{ title: string | null; content: string } | null> {
  try {
    const headers: Record<string, string> = { "User-Agent": BOT_UA, Accept: "text/plain", "X-Return-Format": "markdown" };
    const key = process.env.JINA_API_KEY?.trim();
    if (key) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(`https://r.jina.ai/${url}`, { headers, signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!res.ok) return null;
    const text = await res.text();
    const title = text.match(/^Title:\s*(.+)$/m)?.[1]?.trim() ?? null;
    const idx = text.indexOf("Markdown Content:");
    const content = idx >= 0 ? text.slice(idx + "Markdown Content:".length) : text;
    return { title, content };
  } catch {
    return null;
  }
}

export async function enrichSite(c: Candidate, useJina: boolean): Promise<EnrichedSite> {
  let title = c.title;
  let description = c.snippet;
  let viaJina = false;
  if (useJina) {
    const r = await readWithJina(c.url);
    if (r) {
      viaJina = true;
      if (r.title) title = r.title;
      const s = summarize(r.content);
      if (s.length > 40) description = s;
    }
  }
  title = (title || c.domain).slice(0, 200);
  description = summarize(description || "");
  return {
    ...c,
    title,
    description,
    category: guessCategory(title, description),
    language: detectLang(`${title} ${description}`),
    viaJina,
  };
}

/** Collect + dedupe search results by domain (in-memory Set before any DB hit). */
export function collectCandidates(
  batches: Array<{ query: string; results: Pick<SearchResult, "url" | "title" | "snippet">[] }>,
  filters: { exclusionList: string[]; blocklist: string[] },
  stats: Pick<AgentStats, "skippedExcluded" | "skippedNoise" | "skippedBlocked" | "skippedDupes">,
): Candidate[] {
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const b of batches) {
    for (const r of b.results) {
      const domain = normalizeDomain(r.url);
      if (!domain || !domain.includes(".")) continue;
      if (seen.has(domain)) {
        stats.skippedDupes++;
        continue;
      }
      seen.add(domain);
      const reason = rejectReason(domain, filters.exclusionList, filters.blocklist);
      if (reason === "excluded") stats.skippedExcluded++;
      else if (reason === "noise") stats.skippedNoise++;
      else if (reason === "blocked") stats.skippedBlocked++;
      if (reason) continue;
      out.push({ domain, url: homeUrl(r.url), title: r.title, snippet: r.snippet, sourceQuery: b.query });
    }
  }
  return out;
}

export async function runDiscoveryAgent(queries: string[] = SEED_QUERIES): Promise<{ runId: string; stats: AgentStats }> {
  const started = Date.now();
  const run = await prisma.agentRun.create({ data: { status: "RUNNING" } });
  const stats: AgentStats = {
    queries: queries.length,
    searchProviders: {},
    searchErrors: [],
    candidates: 0,
    discovered: 0,
    published: 0,
    pendingReview: 0,
    flagged: 0,
    skippedExcluded: 0,
    skippedNoise: 0,
    skippedBlocked: 0,
    skippedDupes: 0,
    enrichedViaJina: 0,
    durationMs: 0,
  };

  try {
    const settings = await getSettings();

    // 1) Search: batches of 3 in parallel, 1.5 s gap between batches.
    const searched: Array<{ query: string; results: SearchResult[] }> = [];
    const batches = chunk(queries, SEARCH_BATCH);
    for (let bi = 0; bi < batches.length; bi++) {
      const batch = batches[bi]!;
      const settled = await Promise.allSettled(batch.map((q) => searchWeb(q)));
      settled.forEach((s, i) => {
        const query = batch[i]!;
        if (s.status === "fulfilled") {
          searched.push({ query, results: s.value.results });
          if (s.value.provider) stats.searchProviders[s.value.provider] = (stats.searchProviders[s.value.provider] ?? 0) + 1;
          if (!s.value.provider) stats.searchErrors.push(`${query}: ${s.value.errors.join("; ")}`.slice(0, 300));
        } else {
          stats.searchErrors.push(`${query}: ${String(s.reason)}`.slice(0, 300));
        }
      });
      if (bi < batches.length - 1) await sleep(SEARCH_GAP_MS);
    }
    await prisma.searchQuery.createMany({ data: queries.map((queryText) => ({ queryText })) });

    // 2) Dedupe + exclusion/noise/blocklist filters (in memory).
    const candidates = collectCandidates(searched, settings, stats);
    stats.candidates = candidates.length;

    // 3) Skip domains already in DB with ONE query (no per-domain findUnique).
    const existing = candidates.length
      ? await prisma.website.findMany({ where: { domain: { in: candidates.map((c) => c.domain) } }, select: { domain: true } })
      : [];
    const existingSet = new Set(existing.map((e) => e.domain));
    const fresh = candidates.filter((c) => !existingSet.has(c.domain)).slice(0, LIST_CAP);
    stats.skippedDupes += candidates.length - fresh.length;

    // 4) Enrich with Jina, 4 at a time; past the time budget / MAX_ENRICH fall back to search snippets.
    const enriched: EnrichedSite[] = [];
    for (const group of chunk(fresh, ENRICH_CONCURRENCY)) {
      const useJina = enriched.length < MAX_ENRICH && Date.now() - started < TIME_BUDGET_MS;
      const results = await Promise.all(group.map((c) => enrichSite(c, useJina)));
      enriched.push(...results);
    }
    stats.enrichedViaJina = enriched.filter((e) => e.viaJina).length;

    // 5) Save. Leak/piracy matches -> FLAGGED (never public). Clean -> ACTIVE when autoApprove, else PENDING_REVIEW.
    for (const site of enriched) {
      const leak = guessLeak(site.url, site.title, site.description);
      const status = leak ? "FLAGGED" : settings.autoApprove ? "ACTIVE" : "PENDING_REVIEW";
      const metadata: Prisma.InputJsonValue = {
        snippet: site.snippet.slice(0, 300),
        viaJina: site.viaJina,
        ...(leak ? { leakKeyword: leak.keyword } : {}),
      };
      try {
        await prisma.website.upsert({
          where: { domain: site.domain },
          update: {}, // existing rows are never overwritten by discovery
          create: {
            domain: site.domain,
            url: site.url,
            title: site.title,
            description: site.description || null,
            category: site.category,
            language: site.language,
            status,
            flagReason: leak ? `${leak.reason}: "${leak.keyword}"` : null,
            sourceQuery: site.sourceQuery,
            metadata,
          },
        });
        stats.discovered++;
        if (status === "FLAGGED") stats.flagged++;
        else if (status === "ACTIVE") stats.published++;
        else stats.pendingReview++;
      } catch (err) {
        stats.searchErrors.push(`save ${site.domain}: ${err instanceof Error ? err.message : String(err)}`.slice(0, 300));
      }
    }

    stats.durationMs = Date.now() - started;
    await prisma.agentRun.update({
      where: { id: run.id },
      data: { status: "SUCCESS", stats: stats as unknown as Prisma.InputJsonValue, finishedAt: new Date() },
    });
    await logAudit("AGENT_RUN", "AgentRun", { runId: run.id, discovered: stats.discovered, flagged: stats.flagged });
    return { runId: run.id, stats };
  } catch (err) {
    stats.durationMs = Date.now() - started;
    const message = err instanceof Error ? err.message : String(err);
    await prisma.agentRun
      .update({
        where: { id: run.id },
        data: { status: "FAILED", error: message.slice(0, 2000), stats: stats as unknown as Prisma.InputJsonValue, finishedAt: new Date() },
      })
      .catch(() => undefined);
    throw err;
  }
}
