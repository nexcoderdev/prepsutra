"use server";

import { redirect } from "next/navigation";
import { aiConfigured, cleanBank, logAudit, runVideoTopics, topUpExams } from "@tk/db";
import { getAdminSession } from "@/lib/auth";
import { revalidateWeb } from "@/lib/revalidate";

export async function runTopUp(fd: FormData) {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  if (!aiConfigured()) redirect("/bank?msg=" + encodeURIComponent("AI_WORKER_URL / AI_WORKER_KEY are not set on the admin project."));
  const exam = String(fd.get("exam") ?? "");
  const stats = await topUpExams([exam], { budgetMs: 100_000, maxCalls: 6, perCall: 5 });
  await logAudit("MOCK_TOPUP_MANUAL", "Question", { exam, inserted: stats.inserted, by: s.user.email });
  redirect("/bank?msg=" + encodeURIComponent(`${exam}: ${stats.calls} AI calls, ${stats.inserted} new questions, ${stats.dropped} dropped, ${stats.neurons} neurons${stats.stoppedBy ? ` (stopped: ${stats.stoppedBy})` : ""}${stats.errors.length ? `, errors: ${stats.errors.slice(0, 2).join(" | ")}` : ""}`));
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
