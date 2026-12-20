"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, prisma } from "@tk/db";
import { getAdminSession } from "@/lib/auth";

async function guard() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  return s;
}

const okId = (x: unknown) => typeof x === "string" && /^[a-z0-9]{8,40}$/i.test(x);

/** Resolve every open report of a question; optionally hide it for good or put it back into mocks. */
export async function resolveReports(fd: FormData) {
  const s = await guard();
  const qid = fd.get("questionId");
  const action = String(fd.get("action") ?? "dismiss");
  if (!okId(qid)) return;
  const questionId = qid as string;
  await prisma.questionReport.updateMany({ where: { questionId, resolved: false }, data: { resolved: true } });
  if (action === "hide") await prisma.question.update({ where: { id: questionId }, data: { hidden: true, flagReason: "admin: hidden after report" } });
  if (action === "restore") await prisma.question.update({ where: { id: questionId }, data: { hidden: false, flagReason: null, reportCount: 0 } });
  if (action === "delete") await prisma.question.delete({ where: { id: questionId } }).catch(() => undefined);
  await logAudit("QUESTION_REPORT_RESOLVED", "Question", { questionId, action, by: s.user.email });
  revalidatePath("/reports");
}
