import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAttemptResult } from "@tk/db";
import { ResultView } from "@/components/mock/ResultView";
import { safe } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Result & Solutions", robots: { index: false, follow: false } };

export default async function ResultPage({ params }: { params: { id: string } }) {
  if (!/^[a-z0-9]{8,40}$/i.test(params.id)) notFound();
  const data = await safe(() => getAttemptResult(params.id), null);
  if (!data) notFound();
  return <ResultView data={data} />;
}
