import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExam, getMockForTest } from "@tk/db";
import { TestRunner, type TestMock, type TestPaper, type TestQuestion, type TestSection } from "@/components/mock/TestRunner";
import { safe } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Mock Test", robots: { index: false, follow: true } };

export default async function MockTestPage({ params }: { params: { id: string } }) {
  if (!/^[a-z0-9]{8,40}$/i.test(params.id)) notFound();
  const data = await safe(() => getMockForTest(params.id), null);
  if (!data || data.questions.length === 0) notFound();
  const { mock, questions } = data;
  const exam = getExam(mock.examSlug);
  const testMock: TestMock = {
    id: mock.id,
    examSlug: mock.examSlug,
    type: mock.type,
    title: mock.title,
    titleHi: mock.titleHi,
    durationSec: mock.durationSec,
    sections: mock.sections as unknown as TestSection[],
    papers: (mock.papers as unknown as TestPaper[] | null) ?? null,
    sourceRef: mock.sourceRef,
  };
  return (
    <TestRunner
      mock={testMock}
      questions={questions as TestQuestion[]}
      examName={exam?.name ?? "Daily Free Quiz"}
      examNameHi={exam?.nameHi ?? "आज की फ्री क्विज़"}
      topupExam={exam && mock.type !== "PYQ" ? exam.slug : null}
      calculatorAllowed={Boolean(exam?.calculator)}
    />
  );
}
