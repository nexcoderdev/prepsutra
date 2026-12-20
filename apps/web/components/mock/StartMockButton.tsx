"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSeen } from "@/lib/store";

export interface StartMockProps {
  exam: string;
  type?: "AI_MIX" | "SECTIONAL" | "TOPIC";
  section?: string;
  topics?: string[];
  count?: number;
  difficulty?: "MIXED" | "EASY" | "MEDIUM" | "HARD";
  label: string;
  sublabel?: string;
  variant?: "primary" | "ghost" | "link";
  className?: string;
}

/**
 * Starts a brand-new mock (assembled fresh on the server). Works without JS as a plain form POST;
 * with JS it sends the ids this device has already seen so the new mock avoids repeats.
 */
export function StartMockButton({ exam, type = "AI_MIX", section, topics, count, difficulty, label, sublabel, variant = "primary", className = "" }: StartMockProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // When the bank is short the server writes the missing questions first (up to ~45 s): say so after a few seconds.
  useEffect(() => {
    if (!busy) return setSlow(false);
    const t = setTimeout(() => setSlow(true), 3500);
    return () => clearTimeout(t);
  }, [busy]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/mock/new", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ exam, type, section, topics, count, difficulty, exclude: getSeen().slice(0, 2500) }),
      });
      const j = (await res.json()) as { id?: string; error?: string; empty?: boolean };
      if (!res.ok || !j.id) throw new Error(j.empty ? "प्रश्न बैंक अभी तैयार हो रहा है — थोड़ी देर बाद कोशिश करें। The question bank for this pick is still being built." : j.error ?? "Error");
      router.push(`/mock/m/${j.id}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : String(e2));
      setBusy(false);
    }
  }

  const cls =
    variant === "primary" ? "btn-primary" : variant === "ghost" ? "btn-ghost" : "text-sm font-semibold text-neon underline-offset-4 hover:underline";
  return (
    <form method="post" action="/api/mock/new" onSubmit={onSubmit} className={variant === "link" ? "inline" : ""}>
      <input type="hidden" name="exam" value={exam} />
      <input type="hidden" name="type" value={type} />
      {section ? <input type="hidden" name="section" value={section} /> : null}
      {topics?.length ? <input type="hidden" name="topics" value={topics.join(",")} /> : null}
      {count ? <input type="hidden" name="count" value={count} /> : null}
      {difficulty ? <input type="hidden" name="difficulty" value={difficulty} /> : null}
      <button type="submit" disabled={busy} className={`${cls} ${className}`} aria-busy={busy}>
        {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
        <span className="flex flex-col items-center leading-tight">
          <span>{busy ? (slow ? "नए प्रश्न लिखे जा रहे हैं…" : "नया मॉक बन रहा है…") : label}</span>
          {busy && slow ? <span className="text-[11px] font-medium opacity-75">Writing fresh questions · up to 45 s</span> : null}
          {sublabel && !busy ? <span className="text-[11px] font-medium opacity-75">{sublabel}</span> : null}
        </span>
      </button>
      {err ? (
        <p className="mt-2 text-xs text-rose-300" role="alert">
          {err}
        </p>
      ) : null}
    </form>
  );
}
