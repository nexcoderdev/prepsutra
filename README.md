# Tayyarix (repo: prepsutra)

**Hindi competitive-exam prep websites ka free aggregator.**
Ek discovery agent web par Hindi exam-prep sites dhoondhta hai (DuckDuckGo → optional Serper), unhe Jina Reader se padhkar category/language guess karta hai, original/paid brands (Testbook, Adda247, Unacademy …) ko **kabhi** list nahi karta, aur ek health monitor har 6 ghante sites ko ping karke dead sites ko alag "Deleted websites" page par bhej deta hai. Piracy/leak jaisi sites (e.g. "cracked apk", "leak", "लीक") public nahi hoti — wo FLAGGED hoke public catalog se chhupi rehti hain.

A free aggregator of Hindi competitive-exam prep websites: discovery agent + health monitor + fast public catalog. 100% free stack: Next.js 14, Prisma + Neon Postgres, GitHub Actions cron, Vercel Hobby.

## Monorepo layout

```
packages/db     Prisma schema + client, discovery agent, health monitor, filters (exclusion, blocklist, leak), seed
apps/web        Public site (catalog, search, site detail, deleted sites, sitemap, mocks) + /api/cron/*
tests/          Vitest unit tests (pure logic — no DB needed)
.github/workflows  health.yml (every 6 h), discovery.yml (daily 03:30 UTC), video-topics.yml (video-topics daily + mock-topup every 3 h)
```

## Local development

Requirements: Node 18.18+ (20 LTS recommended), npm 10, a Postgres database (Neon free tier, or local Postgres).

```bash
npm install                      # also runs prisma generate

# env files (see .env.example for every key; placeholders only)
cp .env.example packages/db/.env          # DATABASE_URL, DIRECT_URL
cp .env.example apps/web/.env.local       # keep the web keys

npm run db:push                  # create tables (uses DIRECT_URL)
npm run db:fts                   # full-text GIN index (raw SQL)
npm run db:seed                  # settings, sample sites, mock bank
#   or all three: npm run db:setup

npm run dev:web                  # http://localhost:3000
```

Local Postgres works too: put the same `postgresql://…` URL in both `DATABASE_URL` and `DIRECT_URL`. The Neon serverless adapter is used automatically only for `*.neon.tech` hosts.

Other scripts: `npm test` (vitest), `npm run typecheck`, `npm run build:web`.

## Neon setup (free)

1. Create a project at [neon.tech](https://neon.tech) (pick a region close to your Vercel region, e.g. Singapore / Mumbai).
2. Dashboard → **Connect** → copy two connection strings:
   - **`DATABASE_URL` = pooled** string (host has `-pooler`, add `?sslmode=require`). Used by the web app at runtime.
   - **`DIRECT_URL` = direct** string (same, without `-pooler`). Used only by `prisma db push` / `db execute` from your machine.
3. Put both in `packages/db/.env`, then run `npm run db:push`, `npm run db:fts`, `npm run db:seed`.

The web app only needs `DATABASE_URL`; `DIRECT_URL` is not required on Vercel.

## Deploy: one Vercel project

Import the repo in Vercel as **one** project with Root Directory `apps/web` (Framework = Next.js, default build/install commands; the `build` script runs `prisma generate` then `next build`). Keep "Include source files outside of the Root Directory" ON so `packages/db` is available. The old admin panel was removed; the cron endpoints now live in the web app under `/api/cron/*`.

### Env vars (web project)

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** string |
| `NEXT_PUBLIC_SITE_NAME` | e.g. `Tayyarix` |
| `NEXT_PUBLIC_SITE_URL` | e.g. `https://tayyarix.vercel.app` |
| `CRON_SECRET` | random string (same value as the GitHub secret) |
| `AI_WORKER_URL` / `AI_WORKER_KEY` | optional — Workers AI question generation |
| `SERPER_API_KEY` | optional — Serper free tier fallback search |
| `JINA_API_KEY` | optional — raises Jina Reader rate limit |
| `CHECK_INTERVAL_HOURS`, `MAX_CONSECUTIVE_FAILURES`, `AUTO_APPROVE`, `HEALTH_CONCURRENCY`, `AI_DAILY_NEURONS`, `PRISMA_NEON_ADAPTER` | optional tuning |

Cron runs revalidate the public cache in-process (`revalidateTag("websites")` + `revalidatePath("/", "layout")`).

## Cron via GitHub Actions (free)

Repo → Settings → Secrets and variables → Actions:

- `CRON_SECRET` — same value as the web project's `CRON_SECRET` (required)
- `WEB_URL` — optional override; defaults to `https://tayyarix.vercel.app`

Workflows (all also have a manual **Run workflow** button via `workflow_dispatch`):

- `.github/workflows/health.yml` — `0 */6 * * *` → `GET $WEB_URL/api/cron/health`
- `.github/workflows/discovery.yml` — `30 3 * * *` (09:00 IST) → `GET $WEB_URL/api/cron/discovery`
- `.github/workflows/video-topics.yml` — `15 2 * * *` → `/api/cron/video-topics`; `45 */3 * * *` → `/api/cron/mock-topup`; manual → `/api/cron/bank-clean`

Each sends `Authorization: Bearer $CRON_SECRET` (timing-safe compare); anything else gets 401. GitHub Actions is used instead of Vercel Cron because Vercel Hobby allows only daily crons, and health / mock-topup run several times a day.

## How it works (short)

- **Exclusion**: 18 original brands, matched after normalising (`www.`, protocol, path) with subdomain suffix matching; enforced on discovery and manual add. Stored in the `Setting` table.
- **Blocklist**: domains in the blocklist setting are never re-added.
- **Leak filter**: piracy phrases → status FLAGGED (hidden from the public catalog). Ordinary prep language like "crack SSC CGL" is not flagged.
- **Health**: HEAD → GET fallback, 8 s timeout, 5 in parallel; success → ACTIVE, 3 consecutive failures (configurable) → DELETED; a DELETED site that comes back is restored.
- **Categories**: keyword regex, priority Mock Tests → Hindi Grammar → Current Affairs → PYQ → Typing → Study Material → YouTube → Blogs → Others.

## Limitations / notes

- DuckDuckGo HTML may rate-limit or block datacenter IPs; set `SERPER_API_KEY` for a free fallback.
- Jina Reader keyless limit ≈ 20 req/min (the agent stays under it).
- Neon free tier: 0.5 GB storage per project (plenty for this data).
- Vercel Hobby function duration limits apply to the cron routes (`maxDuration = 300`); the health run stops early and continues next run if it runs out of time.
- `next build` without a reachable database still succeeds: pages render an empty fallback and ISR fills them in once deployed.

## Mock Test platform

Free, unlimited, bilingual (हिंदी + English) mock tests for 32 Indian government exams at `/mock` on the web app:
full mocks in the official pattern (sectional timers, negative marking), sectional/topic mocks, previous-year papers
(admin-imported, with year + source), trending-topic mocks from new YouTube lessons, a daily 10-question quiz, and a
result page with per-question analysis. AI generation runs through the `prepsutra-ai` Cloudflare Worker
(`workers/prepsutra-ai/worker.js`) and is optional. See **[DEPLOY-MOCK.md](./DEPLOY-MOCK.md)**.
