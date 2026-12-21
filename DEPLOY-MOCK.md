# Deploying the Mock Test platform

The mock platform ships inside the existing monorepo. Nothing else changes: the website directory, the admin
and the discovery/health crons keep working exactly as before. **All schema changes are additive** (new tables
and enums only) and are applied by the admin build's `npm run db:setup` (`prisma db push` + fts + seed).

What works with zero new configuration:

- 32 exams (pattern, syllabus, strategy, official links) from `packages/db/src/exams/registry.ts`, synced to the `Exam` table by the seed.
- 76 hand-written starter questions (`source = SAMPLE`, not PYQ) so mocks, daily quiz, results and solutions work on first deploy.
- Full mocks, sectional mocks, topic mocks, daily quiz, results with per-question analysis, history/streak/bookmarks (localStorage), PYQ import in admin.

What needs the AI Worker (otherwise it is skipped gracefully, the site keeps serving the existing bank):

- AI top-up of the bank (`/api/mock/topup` on web, `/api/cron/mock-topup` on admin, "Top up now" in admin).
- Trending-topic mocks from YouTube (`/api/cron/video-topics`) — without AI it only records new videos.

---

## 1. New environment variables

| Where | Key | Value |
|---|---|---|
| Vercel **web** project (`prepsutra-web`) | `AI_WORKER_URL` | `https://prepsutra-ai.<your-subdomain>.workers.dev` (no trailing slash) |
| Vercel **web** project | `AI_WORKER_KEY` | same random string as the Worker's `PS_KEY` |
| Vercel **admin** project (`prepsutra-admin`) | `AI_WORKER_URL` | same as above |
| Vercel **admin** project | `AI_WORKER_KEY` | same as above |
| Cloudflare Worker `prepsutra-ai` | `PS_KEY` (**secret**) | a long random string, e.g. `openssl rand -hex 32` |
| Cloudflare Worker `prepsutra-ai` | `AI` (**Workers AI binding**) | binding name exactly `AI` |
| Cloudflare Worker `prepsutra-ai` (optional) | `ALLOWED_ORIGINS` (variable) | `https://prepsutra-web.vercel.app` (default already includes it + `http://localhost:3000`) |

Both keys are read server-side only (`packages/db/src/ai.ts`). After adding them, redeploy both Vercel projects.

Existing variables are unchanged (`DATABASE_URL`, `REVALIDATE_SECRET`, `AUTH_SECRET`, `CRON_SECRET`, `WEB_URL`, …).

## 2. Deploy the Worker (Cloudflare dashboard, copy-paste)

The Worker is one plain JS file: `workers/prepsutra-ai/worker.js` (a copy is also at `/workspace/work/prepsutra-ai-worker/worker.js`).
It contains **no backslash characters**, so pasting it into the dashboard editor cannot corrupt it
(`grep -c '\\' workers/prepsutra-ai/worker.js` prints `0`; a unit test enforces this).

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Create Worker** → name it `prepsutra-ai` → **Deploy** (hello-world).
2. **Edit code** → select all → paste the whole of `worker.js` → **Deploy**.
3. Worker → **Settings → Bindings → Add → Workers AI** → variable name `AI` → Save.
4. Worker → **Settings → Variables and Secrets → Add** → type **Secret**, name `PS_KEY`, value = your random string → Save.
5. (Optional) add a plain variable `ALLOWED_ORIGINS` if the web app lives on another domain.
6. Test:
   ```bash
   curl https://prepsutra-ai.<sub>.workers.dev/health
   # {"ok":true,"service":"prepsutra-ai","model":"@cf/meta/llama-3.3-70b-instruct-fp8-fast","ai":true,"key":true}
   curl -X POST https://prepsutra-ai.<sub>.workers.dev/generate \
     -H "content-type: application/json" -H "x-ps-key: $PS_KEY" \
     -d '{"exam":"SSC CGL","subject":"Quantitative Aptitude","topic":"Percentage","count":3,"difficulty":"MIXED","pyqStyle":true}'
   ```

CLI alternative: `cd workers/prepsutra-ai && npx wrangler deploy && npx wrangler secret put PS_KEY` (uses `wrangler.toml`, which declares the `AI` binding).

Endpoints:

- `POST /generate` `{exam, subject, topic, count<=10, difficulty: EASY|MEDIUM|HARD|MIXED, pyqStyle}` → bilingual MCQs. Each item is validated (4 options in both languages, answerIndex 0–3, explanation present, no duplicates); then a second model pass solves every question independently and **drops any question whose answer disagrees**; options are shuffled to remove positional bias.
- `POST /topics` `{titles[], exams[], catalogue}` → maps video titles to catalogue topics (non-catalogue answers are dropped).
- `GET /health`.
- Auth: header `x-ps-key` must equal `PS_KEY`. CORS: allowed origins only.

Workers AI free tier: 10,000 neurons/day (resets 00:00 UTC). Since Dec 2026 Llama 4 Scout writes the questions and
Llama 3.3 70B checks every answer: one 5-question `/generate` call costs **≈250–480 neurons** (measured; the Worker
returns `usage.neurons`), i.e. roughly 20–35 calls ≈ 60–110 new questions per day on the free tier. The app keeps a
per-day counter (`Setting aiNeurons:<UTC date>`, shown on admin → Mock bank): top-ups stop at 80 % of
`AI_DAILY_NEURONS` (default 10000) and spread it over the day's runs; the rest is kept for filling a short mock live
(`/api/mock/new` generates the missing questions within ~45 s). On a Workers Paid plan set `AI_DAILY_NEURONS` higher on
both Vercel projects.

Quality rules (worker + `packages/db/src/mock/quality.ts`): no question may need a figure, image, diagram, chart, table
image or mirror/water image; truncated stems (ending in `,` / `says` / a bare `Conclusions:`; unbalanced quotes,
brackets or `$`) are dropped; line breaks are kept (syllogisms, data rows, series); maths is LaTeX in `$…$` rendered
with KaTeX. Picture-only topics (figure counting, mirror/water images, paper folding, embedded figures, figure series, figure
odd-one-out) are NEVER written by the AI. Students can report a question; 2 reports hide it (admin → Reports).

### Generated questions (source `GEN`, label “Practice · generated”)

`packages/db/src/gen` holds procedural generators whose answers are computed by code and unit-tested by an
independent method (`tests/generators.test.ts`): figure topics with real SVG figures (`Question.stemSvg`,
`Question.optionSvgs`, sanitised again on render, drawn in `currentColor` for dark/light/print) and common text topics
(number/letter series, BODMAS, percentage, profit-loss, SI/CI, ratio, average, time-work, speed, HCF/LCM, ages,
mixture, partnership, mensuration, quadratic, DI tables, coding-decoding, direction, ranking, analogy, missing number,
classification, calendar/clock, inequality, dictionary order).

- The admin build's seed tops every generator topic up to its target (`seedGeneratedBank`; `SKIP_GEN_SEED=1` to skip).
- Every top-up (cron / admin “Top up now” / web background) seeds GEN first, then calls Workers AI; a failed AI call
  falls back to the topic's generator.
- Mock assembly prefers unseen PYQ/AI/sample questions; GEN is the final fill before live AI, so full mocks always
  reach their count instantly.
- Workers AI error 4006 (daily free allocation used up) sets `Setting aiQuotaBlock` = next 00:00 UTC + 10 min: AI is
  skipped until then (shown on admin → Mock bank); the next top-up probes with a single call first.

## 3. GitHub Actions

New workflow: `.github/workflows/video-topics.yml` (modeled on `discovery.yml`).

| Job | Schedule | Calls |
|---|---|---|
| `video-topics` | daily 02:15 UTC (07:45 IST) | `GET {ADMIN_URL}/api/cron/video-topics` |
| `mock-topup` | every 3 h at :45 | `GET {ADMIN_URL}/api/cron/mock-topup` — cleans the bank, then tops up the shortest topics across **all** exams (popular first), 3 Worker calls in parallel, within this run's share of the daily neuron budget |
| `bank-clean` | manual only | `GET {ADMIN_URL}/api/cron/bank-clean` — hide figure-dependent / truncated / broken-math questions, repair fixable text |

Secrets needed: **`ADMIN_URL`** and **`CRON_SECRET`** — the same two the existing discovery/health workflows already use. Nothing new.
Run it once by hand: Actions → "Mock bank (video topics + top-up)" → Run workflow.

Both routes are protected by `checkCronAuth` (`Authorization: Bearer $CRON_SECRET`), like the existing crons.

## 4. YouTube channels

Seeded create-only into the `VideoChannel` table (edit in admin → **Video channels**). Verified on 2026-12-18 by fetching
`https://www.youtube.com/feeds/videos.xml?channel_id=<id>` and checking the feed title:

| Channel | Channel id |
|---|---|
| Rojgar with Ankit | `UC5H9MzrMkJ5iuN11vV2PLhA` |
| STUDY 91 | `UCJByUTuic75MEcGp_sBqajQ` |
| Parcham Classes | `UC9IBv9i3bTd6zKS2hlj7-Bw` |
| Khan Global Studies | `UC7krt1E6XvrywJBu0ZOyq3Q` |

TODO (admin): add more channels from the admin page — it fetches the feed to verify each new id.

## 5. PYQ honesty

- `source = PYQ` is only created by the admin **PYQ import** page, and every row must have a `year` and a `sourceRef`.
- AI questions are `source = AI` (or `VIDEO_TOPIC`) with `pyqStyle = true` and are labelled **“AI · PYQ pattern”** everywhere in the UI.
- Starter questions are `source = SAMPLE` and labelled **“Sample”**.
- Admin → **Questions** lets you verify, fix the answer of, or delete any question.

## 6. Local development

```bash
npm install
# packages/db/.env with DATABASE_URL + DIRECT_URL (+ ADMIN_EMAIL / ADMIN_PASSWORD)
npm run db:setup        # creates the new tables, syncs exams, inserts sample questions
npm run dev:web         # http://localhost:3000/mock
npm run dev:admin       # http://localhost:3001/bank, /questions, /pyq, /channels
npm run typecheck && npm test
```
