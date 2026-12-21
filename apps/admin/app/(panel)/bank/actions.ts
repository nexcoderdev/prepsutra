"use server";

import { redirect } from "next/navigation";
import { cleanBank, logAudit, runVideoTopics, seedGeneratedBank, topUpExams } from "@tk/db";
import { getAdminSession } from "@/lib/auth";
import { revalidateWeb } from "@/lib/revalidate";

export async function runTopUp(fd: FormData) {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  const exam = String(fd.get("exam") ?? "");
  const stats = await topUpExams([exam], { budgetMs: 100_000, maxCalls: 6, perCall: 5 });
  await logAudit("MOCK_TOPUP_MANUAL", "Question", { exam, inserted: stats.inserted, by: s.user.email });
  redirect("/bank?msg=" + encodeURIComponent(`${exam}: +${stats.gen?.inserted ?? 0} generated, +${stats.genFallback ?? 0} generator fallback, ${stats.calls} AI calls, ${stats.inserted} new questions, ${stats.dropped} dropped, ${stats.neurons} neurons${stats.stoppedBy ? ` (stopped: ${stats.stoppedBy})` : ""}${stats.errors.length ? `, errors: ${stats.errors.slice(0, 2).join(" | ")}` : ""}`));
}

export async function runGenSeed() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  const g = await seedGeneratedBank({ maxTotal: 4000, budgetMs: 100_000 });
  await logAudit("GEN_SEED_MANUAL", "Question", { inserted: g.inserted, topics: g.topics.length, by: s.user.email });
  redirect("/bank?msg=" + encodeURIComponent(`Generated: +${g.inserted} questions across ${g.topics.length} topics in ${g.ms} ms`));
}

export async function runVideos() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  const stats = await runVideoTopics({ budgetMs: 100_000, maxTopics: 2 });
  await logAudit("VIDEO_TOPICS_MANUAL", "Mock", { ...stats, errors: stats.errors.length, by: s.user.email });
  if (stats.mocks) await revalidateWeb();
  redirect("/bank?msg=" + encodeURIComponent(`Videos: ${stats.newVideos} new, ${stats.topics} topics, ${stats.questions} questions, ${stats.mocks} trending mocks${stats.skipped ? ` (${stats.skipped})` : ""}`));
}

export async function runClean() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  const c = await cleanBank({ budgetMs: 100_000 });
  await logAudit("BANK_CLEAN_MANUAL", "Question", { scanned: c.scanned, hidden: c.hidden, fixed: c.fixed, by: s.user.email });
  redirect("/bank?msg=" + encodeURIComponent(`Clean: scanned ${c.scanned}, hidden ${c.hidden}, repaired ${c.fixed} · ${JSON.stringify(c.reasons)}`));
}
