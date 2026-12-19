"use server";

import { redirect } from "next/navigation";
import { EXAM_SLUGS, insertQuestions, logAudit, parsePyqImport, rebuildPyqMocks, syncExams } from "@tk/db";
import { getAdminSession } from "@/lib/auth";
import { revalidateWeb } from "@/lib/revalidate";

export interface ImportState {
  ok: boolean;
  inserted: number;
  duplicates: number;
  papers: number;
  errors: Array<{ row: number; reason: string }>;
  message?: string;
}

export async function importPyq(_prev: ImportState | null, fd: FormData): Promise<ImportState> {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  const text = String(fd.get("payload") ?? "").slice(0, 2_000_000);
  const examSlug = String(fd.get("examSlug") ?? "") || undefined;
  if (!text.trim()) return { ok: false, inserted: 0, duplicates: 0, papers: 0, errors: [], message: "Paste JSON or CSV first." };
  const parsed = parsePyqImport(text, new Set(EXAM_SLUGS), { examSlug });
  if (parsed.rows.length === 0) return { ok: false, inserted: 0, duplicates: 0, papers: 0, errors: parsed.errors.slice(0, 50), message: "No valid rows." };
  await syncExams();
  const ins = await insertQuestions(
    parsed.rows.map((r) => ({
      ...r,
      source: "PYQ" as const,
      pyqStyle: false,
      // Entered by an admin with a year + source reference: counted as verified PYQ.
      verified: true,
    })),
  );
  let papers = 0;
  for (const slug of new Set(parsed.rows.map((r) => r.examSlug))) papers += await rebuildPyqMocks(slug);
  await logAudit("PYQ_IMPORTED", "Question", { inserted: ins.inserted, duplicates: ins.duplicates, errors: parsed.errors.length, by: s.user.email });
  await revalidateWeb();
  return { ok: true, inserted: ins.inserted, duplicates: ins.duplicates, papers, errors: parsed.errors.slice(0, 50) };
}

export async function rebuildAllPyq(): Promise<void> {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  for (const slug of EXAM_SLUGS) await rebuildPyqMocks(slug);
  await revalidateWeb();
  redirect("/pyq?rebuilt=1");
}
