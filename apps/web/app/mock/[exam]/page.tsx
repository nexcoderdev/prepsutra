import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EXAMS, categoryLabel, examPapers, getExam, sectionSyllabus, sectionTotals, topicLabel } from "@tk/db";
import { SITE_NAME, SITE_URL } from "@tk/db/pure";
import { StartMockButton } from "@/components/mock/StartMockButton";
import { FullMockStarter } from "@/components/mock/FullMockStarter";
import { TopicPractice, type TopicOption } from "@/components/mock/TopicPractice";
import { TrendingList } from "@/components/mock/TrendingList";
import { QueryNotice } from "@/components/mock/QueryNotice";
import { CardGridSkeleton } from "@/components/mock/Skeletons";
import { fmtMarks } from "@/components/mock/labels";
import { getBankSize, getPyqPapers } from "@/lib/mock";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return EXAMS.map((e) => ({ exam: e.slug }));
}

export function generateMetadata({ params }: { params: { exam: string } }): Metadata {
  const e = getExam(params.exam);
  if (!e) return {};
  const t = sectionTotals(e.sections);
  const title = `${e.nameHi} फ्री मॉक टेस्ट, सिलेबस व पैटर्न | ${e.short} Free Mock Test`;
  const description = `${e.name}: ${t.questions} प्रश्न, ${fmtMarks(t.marks)} अंक, ${e.durationMin} मिनट. Free unlimited ${e.short} mock tests in Hindi & English with official pattern, syllabus, strategy and previous year papers.`;
  return {
    title,
    description,
    alternates: { canonical: `/mock/${e.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/mock/${e.slug}`, siteName: SITE_NAME, type: "website" },
    keywords: [e.name, e.nameHi, `${e.short} mock test`, `${e.short} syllabus`, `${e.short} exam pattern`, ...e.keywords],
  };
}

async function PyqPapers({ slug }: { slug: string }) {
  const papers = await getPyqPapers(slug);
  if (papers.length === 0) {
    return (
      <div className="glass p-5 text-sm text-slate-300">
        <p>
          अभी इस परीक्षा का कोई सत्यापित पिछले वर्ष का प्रश्नपत्र नहीं जोड़ा गया है। हम केवल वर्ष व स्रोत वाले असली प्रश्न ही “PYQ” कहते हैं — AI प्रश्न कभी PYQ नहीं कहलाते।
        </p>
        <p className="mt-1 text-slate-400">No verified previous-year paper has been added for this exam yet. Until then, use the PYQ-pattern mocks below.</p>
      </div>
    );
  }
  const years = [...new Set(papers.map((p) => p.year))];
  return (
    <div className="space-y-4">
      {years.map((y) => (
        <div key={String(y)}>
          <h3 className="text-sm font-semibold text-slate-300">{y}</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {papers
              .filter((p) => p.year === y)
              .map((p) => (
                <li key={p.id}>
                  <Link href={`/mock/m/${p.id}`} prefetch={false} className="glass glass-hover flex items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-white">{p.shift ?? p.titleHi}</span>
                      <span className="block text-[11px] text-slate-500">
                        {p.count} Q · {p.attemptCount} attempts{p.sourceRef ? ` · ${p.sourceRef.slice(0, 40)}` : ""}
                      </span>
                    </span>
                    <span className="badge bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">PYQ</span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

async function BankInfo({ slug }: { slug: string }) {
  const n = await getBankSize(slug);
  return (
    <p className="text-xs text-slate-400">
      इस परीक्षा के विषयों में {n.toLocaleString("en-IN")} प्रश्न उपलब्ध · {n.toLocaleString("en-IN")} questions in the bank for this exam&apos;s subjects (हर मॉक शुरू होने पर बैंक अपने आप बढ़ता है)
    </p>
  );
}

export default function ExamPage({ params }: { params: { exam: string } }) {
  const e = getExam(params.exam);
  if (!e) notFound();
  const totals = sectionTotals(e.sections);
  const papers = examPapers(e);
  const cat = categoryLabel(e.category);
  const topicOptions: TopicOption[] = [];
  const seen = new Set<string>();
  for (const s of e.sections) {
    for (const t of [...s.topics].sort((a, b) => b.weight - a.weight)) {
      const k = `${t.subject}:${t.topic}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const l = topicLabel(t.subject, t.topic);
      topicOptions.push({ key: k, en: l.en, hi: l.hi, section: `${s.nameHi} · ${s.name}` });
    }
  }
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Mock Tests", item: `${SITE_URL}/mock` },
      { "@type": "ListItem", position: 2, name: e.name, item: `${SITE_URL}/mock/${e.slug}` },
    ],
  };

  return (
    <div className="space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-xs text-slate-500" aria-label="Breadcrumb">
        <Link href="/mock" className="hover:text-neon">
          Mock Tests
        </Link>{" "}
        / <span className="text-slate-300">{e.short}</span>
      </nav>

      <section className="glass relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-neon-2/20 blur-3xl" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{cat.hi} · {cat.en}</span>
          <span className="chip">{e.stageHi}</span>
          {e.patternBasis === "indicative" ? <span className="chip !border-amber-300/40 !text-amber-200">सांकेतिक विभाजन · indicative split</span> : null}
        </div>
        <h1 className="mt-3 font-display text-[26px] font-bold leading-tight text-white sm:text-4xl">
          <span className="neon-text">{e.nameHi}</span>
        </h1>
        <p className="text-slate-300">
          {e.name} · {e.body}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["प्रश्न · Questions", totals.questions],
            ["अंक · Marks", fmtMarks(totals.marks)],
            ["समय · Time", `${e.durationMin} min`],
            ["नेगेटिव · Negative", e.sections.some((s) => s.negative > 0) ? [...new Set(e.sections.map((s) => `−${fmtMarks(s.negative)}`))].join(" / ") : "None"],
          ].map(([k, v]) => (
            <div key={String(k)} className="rounded-xl bg-white/[0.04] px-3 py-2.5">
              <dt className="text-[11px] text-slate-400">{k}</dt>
              <dd className="font-display text-lg font-bold text-white">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <FullMockStarter exam={e.slug} total={totals.questions} />
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <a href="#pyq" className="btn-ghost">
              PYQ पेपर
            </a>
            <a href="#topics" className="btn-ghost">
              टॉपिक मॉक
            </a>
          </div>
        </div>
        <ul className="mt-4 flex flex-wrap gap-1.5 text-[11px] text-slate-300" aria-label="What every mock includes">
          {["पूरे " + totals.questions + " प्रश्न · full count", "हिंदी + English", "गणित सूत्र (KaTeX)", "रफ़ शीट · rough sheet", "हर प्रश्न का हल", "रैंक व percentile"].map((x) => (
            <li key={x} className="rounded-full border border-neon/20 bg-neon/5 px-2.5 py-1">
              {x}
            </li>
          ))}
        </ul>
        <Suspense fallback={null}>
          <QueryNotice />
        </Suspense>
        <div className="mt-4">
          <Suspense fallback={<span className="skeleton inline-block h-3 w-64" />}>
            <BankInfo slug={e.slug} />
          </Suspense>
        </div>
        <p className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/5 px-3 py-2 text-xs text-amber-100">
          ⚠️ पैटर्न व सिलेबस बदल सकते हैं — <b>आधिकारिक अधिसूचना से सत्यापित करें</b> (official notification se verify karein):{" "}
          <a href={e.officialSite} target="_blank" rel="noopener noreferrer" className="font-semibold text-neon underline-offset-2 hover:underline">
            {e.officialSite.replace(/^https:\/\//, "")} ↗
          </a>
        </p>
      </section>

      <section aria-labelledby="pattern-h">
        <h2 id="pattern-h" className="section-title">
          परीक्षा पैटर्न <span className="text-base font-normal text-slate-400">· Exam pattern</span>
        </h2>
        <div className="glass mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-slate-400">
              <tr className="border-b border-white/10">
                <th className="px-4 py-3">खंड · Section</th>
                <th className="px-3 py-3 text-right">प्रश्न</th>
                <th className="px-3 py-3 text-right">अंक</th>
                <th className="px-3 py-3 text-right">+ / −</th>
                {papers.length > 1 ? <th className="px-3 py-3 text-right">समय</th> : null}
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {e.sections.map((s) => {
                const p = papers.find((x) => x.sectionIds.includes(s.id));
                return (
                  <tr key={s.id} className="border-b border-white/5 last:border-0">
                    <td className="px-4 py-3">
                      <span className="block text-white">{s.nameHi}</span>
                      <span className="block text-xs text-slate-400">
                        {s.name}
                        {s.qualifying ? " · qualifying" : ""}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{s.questions}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmtMarks(s.questions * s.marks)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      +{fmtMarks(s.marks)} / −{fmtMarks(s.negative)}
                    </td>
                    {papers.length > 1 ? <td className="px-3 py-3 text-right text-xs text-slate-400">{p ? `${p.timeMin}m${p.sectionIds.length > 1 ? "*" : ""}` : ""}</td> : null}
                    <td className="px-3 py-3 text-right">
                      <StartMockButton exam={e.slug} type="SECTIONAL" section={s.id} label="सेक्शनल" variant="link" />
                    </td>
                  </tr>
                );
              })}
              <tr className="font-semibold">
                <td className="px-4 py-3 text-white">कुल · Total</td>
                <td className="px-3 py-3 text-right tabular-nums">{totals.questions}</td>
                <td className="px-3 py-3 text-right tabular-nums">{fmtMarks(totals.marks)}</td>
                <td className="px-3 py-3 text-right" />
                {papers.length > 1 ? <td className="px-3 py-3 text-right text-xs">{e.durationMin}m</td> : null}
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        {papers.length > 1 ? (
          <p className="mt-2 text-xs text-slate-400">
            अलग-अलग समय वाले पेपर/सेक्शन: {papers.map((p) => `${p.nameHi} (${p.timeMin}m)`).join(" · ")}। Separately timed — the mock enforces it. {papers.some((p) => p.sectionIds.length > 1) ? "* shared timer." : ""}
          </p>
        ) : null}
        {e.patternNote ? (
          <p className="mt-2 text-sm text-slate-300">
            {e.patternNoteHi} <span className="text-slate-400">{e.patternNote}</span>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="syl-h" id="syllabus">
        <h2 id="syl-h" className="section-title">
          सिलेबस <span className="text-base font-normal text-slate-400">· Syllabus (section-wise)</span>
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {e.sections.map((s) => {
            const syl = sectionSyllabus(s);
            return (
              <details key={s.id} className="glass group p-4" open={e.sections.length <= 4}>
                <summary className="cursor-pointer list-none">
                  <span className="font-semibold text-white">{s.nameHi}</span> <span className="text-xs text-slate-400">· {s.name}</span>
                  <span className="float-right text-xs text-neon group-open:rotate-180">▾</span>
                </summary>
                <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                  {syl.hi.map((h, i) => (
                    <li key={i} className="flex gap-1.5">
                      <span className="text-neon">•</span>
                      <span>
                        <span className="text-slate-200">{h}</span>
                        <span className="block text-[11px] text-slate-500">{syl.en[i]}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">टॉपिक-वार भार सांकेतिक है और केवल मॉक बनाने में इस्तेमाल होता है। Topic weights are indicative and only steer mock assembly.</p>
      </section>

      <section aria-labelledby="strat-h" id="strategy">
        <h2 id="strat-h" className="section-title">
          तैयारी की रणनीति <span className="text-base font-normal text-slate-400">· Preparation strategy</span>
        </h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-2">
          {e.strategyHi.map((s, i) => (
            <li key={i} className="glass flex gap-3 p-4">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neon/15 font-display text-sm font-bold text-neon">{i + 1}</span>
              <span>
                <span className="block text-slate-100">{s}</span>
                <span className="mt-1 block text-xs text-slate-400">{e.strategyEn[i]}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-slate-500">
          सामान्य मार्गदर्शन — कट-ऑफ़, तिथियाँ व पैटर्न के लिए{" "}
          <a className="text-neon hover:underline" href={e.officialSite} target="_blank" rel="noopener noreferrer">
            आधिकारिक वेबसाइट
          </a>{" "}
          देखें।
        </p>
      </section>

      <section aria-labelledby="pyq-h" id="pyq">
        <h2 id="pyq-h" className="section-title">
          पिछले वर्ष के प्रश्नपत्र <span className="text-base font-normal text-slate-400">· Previous year papers</span>
        </h2>
        <div className="mt-4">
          <Suspense fallback={<CardGridSkeleton n={2} />}>
            <PyqPapers slug={e.slug} />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="topic-h" id="topics">
        <h2 id="topic-h" className="section-title">
          टॉपिक-वार मॉक <span className="text-base font-normal text-slate-400">· Topic-wise mocks</span>
        </h2>
        <div className="mt-4">
          <TopicPractice exam={e.slug} topics={topicOptions} />
        </div>
      </section>

      <section aria-labelledby="tr-h">
        <h2 id="tr-h" className="section-title">
          ट्रेंडिंग <span className="text-base font-normal text-slate-400">· Trending for {e.short}</span>
        </h2>
        <div className="mt-4">
          <Suspense fallback={<CardGridSkeleton n={3} />}>
            <TrendingList exam={e.slug} limit={6} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
