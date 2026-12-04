"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Variant = "primary" | "secondary" | "danger" | "success";

const STYLES: Record<Variant, string> = {
  primary: "bg-orange-600 text-white hover:bg-orange-700",
  secondary: "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50",
  danger: "bg-red-600 text-white hover:bg-red-700",
  success: "bg-emerald-600 text-white hover:bg-emerald-700",
};

/** Calls an admin API, shows a short result, then refreshes the server components. */
export function ApiButton({
  url,
  method = "POST",
  body,
  label,
  busyLabel,
  confirmText,
  variant = "secondary",
  summarize,
}: {
  url: string;
  method?: "POST" | "DELETE";
  body?: Record<string, unknown>;
  label: string;
  busyLabel?: string;
  confirmText?: string;
  variant?: Variant;
  summarize?: "agent" | "health";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, any>;
      if (!res.ok || data.ok === false) {
        setMsg({ ok: false, text: String(data.error ?? `HTTP ${res.status}`) });
      } else {
        let text = "Done";
        if (summarize === "agent" && data.stats) {
          const s = data.stats;
          text = `Saved ${s.discovered} (live ${s.published}, flagged ${s.flagged}, pending ${s.pendingReview}) from ${s.candidates} candidates in ${(s.durationMs / 1000).toFixed(1)} s`;
        } else if (summarize === "health" && data.stats) {
          const s = data.stats;
          text = `Checked ${s.checked}: ${s.online} online, ${s.failed} failed, ${s.died} died, ${s.recovered} recovered (${(s.durationMs / 1000).toFixed(1)} s)`;
        } else if (data.result) {
          text = `HTTP ${data.result.httpStatus ?? "no response"} → ${data.result.status}`;
        }
        if (data.revalidate && data.revalidate.ok === false) text += ` · public cache not refreshed: ${data.revalidate.error}`;
        setMsg({ ok: true, text });
        startTransition(() => router.refresh());
      }
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || pending;
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={run}
        disabled={disabled}
        className={`rounded-lg px-3 py-1.5 text-sm font-semibold disabled:cursor-wait disabled:opacity-60 ${STYLES[variant]}`}
      >
        {disabled ? (busyLabel ?? "Working…") : label}
      </button>
      {msg ? <span className={`max-w-md text-xs ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span> : null}
    </span>
  );
}
