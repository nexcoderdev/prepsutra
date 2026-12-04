-- Full-text search index used by the public search (apps/web/lib/queries.ts).
-- The expression MUST stay identical to the one in the search query or Postgres will not use it.
-- Run after every `prisma db push` (db push may drop indexes it does not know about):
--   npm run db:fts
CREATE INDEX IF NOT EXISTS "Website_fts_idx"
  ON "Website"
  USING GIN (to_tsvector('simple', "title" || ' ' || coalesce("description", '')));
