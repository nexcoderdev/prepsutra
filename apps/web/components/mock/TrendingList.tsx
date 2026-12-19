import Link from "next/link";
import { getExam } from "@tk/db";
import { getTrending } from "@/lib/mock";

export async function TrendingList({ exam, limit = 6 }: { exam?: string; limit?: number }) {
  const items = await getTrending(limit, exam);
  if (items.length === 0) {
    return (
      <p className="glass p-5 text-sm text-slate-400">
        नए YouTube वीडियो के टॉपिक से ट्रेंडिंग मॉक यहाँ रोज़ आएँगे। Trending-topic mocks from new exam-prep videos appear here daily.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((m) => (
        <li key={m.id}>
          <Link href={`/mock/m/${m.id}`} className="glass glass-hover flex h-full flex-col p-4" prefetch={false}>
            <span className="badge w-fit bg-fuchsia-400/15 text-fuchsia-300 ring-1 ring-fuchsia-400/30">Trending · AI</span>
            <span className="mt-2 font-medium text-white">{m.titleHi}</span>
            <span className="text-xs text-slate-400">{m.title}</span>
            <span className="mt-auto pt-3 text-[11px] text-slate-500">
              {getExam(m.examSlug)?.short ?? m.examSlug} · {m.count} Q · {m.attemptCount} attempts · {new Date(m.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
