# prepsutra-ai (Cloudflare Worker)

Bilingual MCQ generator for PrepSutra mock tests on Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`).

- `POST /generate` `{exam, subject, topic, count<=10, difficulty, pyqStyle}` → `{ok, questions[], dropped, disagreed}`
- `POST /topics` `{titles[], exams[], catalogue}` → `{ok, topics[]}`
- `GET /health`

Auth: header `x-ps-key` must equal the `PS_KEY` secret. Binding: Workers AI as `AI`.
`worker.js` contains **no backslash characters** so it survives being pasted into the Cloudflare dashboard
(check with `grep -c '\\' worker.js` → `0`). See `DEPLOY-MOCK.md` at the repo root.
