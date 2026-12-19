"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, prisma, rebuildPyqMocks } from "@tk/db";
import { getAdminSession } from "@/lib/auth";

async function guard() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  return s;
}

function ids(fd: FormData): string[] {
  return fd.getAll("id").map(String).filter((x) => /^[a-z0-9]{8,40}$/i.test(x)).slice(0, 200);
}

export async function verifyQuestions(fd: FormData) {
  const s = await guard();
  const list = ids(fd);
  const value = fd.get("value") !== "false";
  if (list.length) {
    await prisma.question.updateMany({ where: { id: { in: list } }, data: { verified: value } });
    await logAudit(value ? "QUESTIONS_VERIFIED" : "QUESTIONS_UNVERIFIED", "Question", { count: list.length, by: s.user.email });
  }
  revalidatePath("/questions");
}

export async function deleteQuestions(fd: FormData) {
  const s = await guard();
  const list = ids(fd);
  if (list.length) {
    const pyqExams = await prisma.question.findMany({ where: { id: { in: list }, source: "PYQ" }, select: { examSlug: true }, distinct: ["examSlug"] });
    await prisma.question.deleteMany({ where: { id: { in: list } } });
    // Mocks keep their id list; deleted ids simply drop out when the mock is loaded. PYQ papers are rebuilt.
    for (const e of pyqExams) if (e.examSlug) await rebuildPyqMocks(e.examSlug);
    await logAudit("QUESTIONS_DELETED", "Question", { count: list.length, by: s.user.email });
  }
  revalidatePath("/questions");
}

export async function updateAnswer(fd: FormData) {
  const s = await guard();
  const id = String(fd.get("id") ?? "");
  const answerIndex = Number(fd.get("answerIndex"));
  if (!/^[a-z0-9]{8,40}$/i.test(id) || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) return;
  await prisma.question.update({ where: { id }, data: { answerIndex, verified: true } });
  await logAudit("QUESTION_ANSWER_FIXED", "Question", { id, answerIndex, by: s.user.email });
  revalidatePath("/questions");
}
