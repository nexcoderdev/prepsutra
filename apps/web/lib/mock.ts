import { unstable_cache } from "next/cache";
import { bankStats, examBankSize, getExam, listPyqPapers, listTrendingMocks } from "@tk/db";
import { safe } from "@/lib/queries";

export const MOCK_TAG = "mocks";

const _pyq = unstable_cache(async (slug: string) => listPyqPapers(slug), ["pyq-papers"], { revalidate: 300, tags: [MOCK_TAG] });
export const getPyqPapers = (slug: string) =>
  safe(async () => (await _pyq(slug)).map((p) => ({ ...p, count: p.questionIds.length, questionIds: undefined })), [] as Array<{
    id: string;
    title: string;
    titleHi: string;
    year: number | null;
    shift: string | null;
    count: number;
    attemptCount: number;
    sourceRef: string | null;
  }>);

const _trending = unstable_cache(async (limit: number, slug?: string) => listTrendingMocks(limit, slug), ["trending-mocks"], { revalidate: 300, tags: [MOCK_TAG] });
export const getTrending = (limit = 8, slug?: string) =>
  safe(
    async () =>
      (await _trending(limit, slug)).map((m) => ({
        id: m.id,
        examSlug: m.examSlug,
        title: m.title,
        titleHi: m.titleHi,
        sourceRef: m.sourceRef,
        createdAt: new Date(m.createdAt).toISOString(),
        count: m.questionIds.length,
        attemptCount: m.attemptCount,
      })),
    [] as Array<{ id: string; examSlug: string; title: string; titleHi: string; sourceRef: string | null; createdAt: string; count: number; attemptCount: number }>,
  );

const _bankSize = unstable_cache(
  async (slug: string) => {
    const exam = getExam(slug);
    return exam ? examBankSize(exam) : 0;
  },
  ["bank-size"],
  { revalidate: 600, tags: [MOCK_TAG] },
);
export const getBankSize = (slug: string) => safe(() => _bankSize(slug), 0);

const _stats = unstable_cache(async () => bankStats(), ["bank-stats"], { revalidate: 600, tags: [MOCK_TAG] });
export const getBankStats = () => safe(_stats, { total: 0, verified: 0, mocks: 0, attempts: 0, bySource: {} });
