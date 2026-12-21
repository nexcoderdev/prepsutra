# Tayyarix (repo: prepsutra)

**Hindi competitive-exam prep websites ka free aggregator.**
Ek discovery agent web par Hindi exam-prep sites dhoondhta hai (DuckDuckGo → optional Serper), unhe Jina Reader se padhkar category/language guess karta hai, original/paid brands (Testbook, Adda247, Unacademy …) ko **kabhi** list nahi karta, aur ek health monitor har 6 ghante sites ko ping karke dead sites ko alag "Deleted websites" page par bhej deta hai. Piracy/leak jaisi sites (e.g. "cracked apk", "leak", "लीक") public nahi hoti — wo FLAGGED hoke sirf admin ko dikhti hain.

A free aggregator of Hindi competitive-exam prep websites: discovery agent + health monitor + fast public catalog + separate admin panel. 100% free stack: Next.js 14, Prisma + Neon Postgres, NextAuth v5, GitHub Actions cron, Vercel Hobby.

## Monorepo layout

```
packages/db     Prisma schema + client, discovery agent, health monitor, filters (exclusion, blocklist, leak), seed
apps/web        Public site (catalog, search, site detail, deleted sites, sitemap) — read-only
apps/admin      Admin panel (login, websites, flagged, blocklist, settings, queries) + /api/cron/*
tests/          Vitest unit tests (pure logic — no DB needed)
.github/workflows  health.yml (every 6 h) + discovery.yml (daily 03:30 UTC)
```

## Local development

Requirements: Node 18.18+ (20 LTS recommended), npm 10, a Postgres database (Neon free tier, or local Postgres).

```bash
npm install                      # also runs prisma generate

# env files (see .env.example for every key; placeholders only)
cp .env.example packages/db/.env          # DATABASE_URL, DIRECT_URL, ADMIN_EMAIL, ADMIN_PASSWORD
cp .env.example apps/web/.env.local       # keep the web keys
cp .env.example apps/admin/.env.local     # keep the admin keys

npm run db:push                  # create tables (uses DIRECT_URL)
npm run db:fts                   # full-text GIN index (raw SQL)
npm run db:seed                  # admin user, settings, sample sites (needs ADMIN_PASSWORD)
#   or all three: npm run db:setup

npm run dev:web                  # http://localhost:3000
npm run dev:admin                # http://localhost:3001  → /login
```

Local Postgres works too: put the same `postgresql://…` URL in both `DATABASE_URL` and `DIRECT_URL`. The Neon serverless adapter is used automatically only for `*.neon.tech` hosts.

Other scripts: `npm test` (vitest), `npm run typecheck`, `npm run build:web`, `npm run build:admin`.

## Neon setup (free)

1. Create a project at [neon.tech](https://neon.tech) (pick a region close to your Vercel region, e.g. Singapore / Mumbai).
2. Dashboard → **Connect** → copy two connection strings:
   - **`DATABASE_URL` = pooled** string (host has `-pooler`, add `?sslmode=require`). Used by both apps at runtime.
   - **`DIRECT_URL` = direct** string (same, without `-pooler`). Used only by `prisma db push` / `db execute` from your machine.
3. Put both in `packages/db/.env`, then run `npm run db:push`, `npm run db:fts`, `npm run db:seed`.

The apps only need `DATABASE_URL`; `DIRECT_URL` is not required on Vercel.

## Admin password — important

> ⚠️ **`ADMIN_PASSWORD` must be changed to your own strong password and is set ONLY in env** (`packages/db/.env` when you run the seed, and the admin project's env on Vercel). It is never hard-coded: the seed refuses to run without it, refuses the `.env.example` placeholder, needs 10+ characters, stores only a bcrypt hash, and never prints it. To rotate it, set a new `ADMIN_PASSWORD` and run `npm run db:seed` again.

Login: `<admin URL>/login` with `ADMIN_EMAIL` + `ADMIN_PASSWORD`.

## Deploy: two Vercel projects from one repo

Push the repo to GitHub, then in Vercel import the **same repo twice**:

| Vercel project | Root Directory | Purpose |
|---|---|---|
| `taiyari-kosh-web` | `apps/web` | public site |
| `taiyari-kosh-admin` | `apps/admin` | admin panel + cron endpoints |

For both: Framework = Next.js, keep the default build/install commands (each app's `build` script runs `prisma generate` then `next build`; Vercel installs the npm workspace from the repo root). Enable "Include source files outside of the Root Directory" (default ON) so `packages/db` is available.

### Env vars per app

**apps/web**

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** string |
| `REVALIDATE_SECRET` | random string (same value in admin) |
| `NEXT_PUBLIC_SITE_NAME` | e.g. `Tayyarix` |
| `NEXT_PUBLIC_SITE_URL` | e.g. `https://taiyari-kosh-web.vercel.app` |

**apps/admin**

| Key | Value |
|---|---|
| `DATABASE_URL` | Neon **pooled** string |
| `AUTH_SECRET` | random 32+ chars (`openssl rand -base64 32`) |
| `ADMIN_EMAIL` | admin login email |
| `ADMIN_PASSWORD` | **your own strong password — env only, change the placeholder** |
| `CRON_SECRET` | random string (same value as the GitHub secret) |
| `REVALIDATE_SECRET` | must equal the web app's value |
| `WEB_URL` | public web URL, e.g. `https://taiyari-kosh-web.vercel.app` |
| `SERPER_API_KEY` | optional — Serper free tier fallback search |
| `JINA_API_KEY` | optional — raises Jina Reader rate limit |

After every admin write (and after each cron run) the admin app calls `WEB_URL/api/revalidate` with `REVALIDATE_SECRET`, so the public site updates immediately instead of waiting for ISR.

## Cron via GitHub Actions (free)

Repo → Settings → Secrets and variables → Actions → **New repository secret**:

- `CRON_SECRET` — same value as the admin app's `CRON_SECRET`
- `ADMIN_URL` — admin base URL, e.g. `https://taiyari-kosh-admin.vercel.app` (no trailing slash needed)

Workflows (both also have a manual **Run workflow** button via `workflow_dispatch`):

- `.github/workflows/health.yml` — `0 */6 * * *` → `GET $ADMIN_URL/api/cron/health`
- `.github/workflows/discovery.yml` — `30 3 * * *` (09:00 IST) → `GET $ADMIN_URL/api/cron/discovery`

Each sends `Authorization: Bearer $CRON_SECRET`; anything else gets 401.

## How it works (short)

- **Exclusion**: 18 original brands, matched after normalising (`www.`, protocol, path) with subdomain suffix matching; enforced on discovery and manual add. Admin-editable on Settings.
- **Blocklist**: admin can block any domain from the Flagged/Blocklist pages; blocked domains are never re-added.
- **Leak filter**: piracy phrases → status FLAGGED (admin-only, plain text, no link). Ordinary prep language like "crack SSC CGL" is not flagged.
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
