"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Starts a "Retry wrong questions" mock made from this attempt's wrong answers (skipped ones if none were wrong). */
export function RetryWrongButton({ attemptId, wrong, skipped }: { attemptId: string; wrong: number; skipped: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const n = wrong || skipped;
  if (!n) return null;
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/mock/new", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "RETRY", attemptId }) });
      const j = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !j.id) throw new Error(j.error ?? `HTTP ${res.status}`);
      router.push(`/mock/m/${j.id}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : String(e2));
      setBusy(false);
    }
  };
  return (
    <form method="post" action="/api/mock/new" onSubmit={go}>
      <input type="hidden" name="type" value="RETRY" />
      <input type="hidden" name="attemptId" value={attemptId} />
      <button type="submit" disabled={busy} className="btn-ghost w-full border-rose-400/40 text-rose-200 hover:border-rose-300 hover:text-rose-100">
        {busy ? "बन रहा है…" : wrong ? `↻ गलत ${wrong} दोबारा · Retry wrong` : `↻ छोड़े ${skipped} हल करें · Try skipped`}
      </button>
      {err ? <p className="mt-1 text-xs text-rose-300">{err}</p> : null}
    </form>
  );
}
