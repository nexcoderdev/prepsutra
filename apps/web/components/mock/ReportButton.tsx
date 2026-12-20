"use client";

import { useEffect, useState } from "react";
import { addReported, getAnonId, getReported } from "@/lib/store";

const REASONS: Array<[string, string, string]> = [
  ["wrong-answer", "उत्तर गलत है", "Answer is wrong"],
  ["incomplete", "प्रश्न अधूरा / कटा हुआ", "Question incomplete / cut off"],
  ["needs-figure", "चित्र/आकृति चाहिए", "Needs a figure or image"],
  ["translation", "हिंदी-English में अंतर", "Hindi/English mismatch"],
  ["typo", "टाइपो / फ़ॉर्मेटिंग", "Typo / formatting"],
  ["other", "कुछ और", "Something else"],
];

/** "Report issue" for one question. Stored on the server; 2 reports hide the question from new mocks. */
export function ReportButton({ qid, mockId, compact, className = "" }: { qid: string; mockId?: string; compact?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [reason, setReason] = useState("wrong-answer");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setDone(getReported().includes(qid)), [qid]);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId: qid, mockId, reason, note, anonId: getAnonId() }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `HTTP ${res.status}`);
      addReported(qid);
      setDone(true);
      setOpen(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => !done && setOpen(true)}
        disabled={done}
        className={`ps-report-btn ${done ? "opacity-60" : ""} ${className}`}
        aria-label={done ? "Issue reported" : "Report an issue with this question"}
        title={done ? "Reported — thank you" : "Report issue"}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 21V4h11l-1.5 4L15 12H4" />
        </svg>
        {compact ? null : <span>{done ? "Reported" : "Report"}</span>}
      </button>
      {open ? (
        <div className="fixed inset-0 z-[80] grid place-items-end bg-black/60 p-3 backdrop-blur-sm sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby={`rep-${qid}`} onClick={() => setOpen(false)}>
          <div className="ps-sheet w-full max-w-md rounded-2xl border p-5" onClick={(e) => e.stopPropagation()}>
            <h3 id={`rep-${qid}`} className="text-lg font-bold">
              समस्या बताएँ · Report issue
            </h3>
            <p className="mt-1 text-xs opacity-70">2 रिपोर्ट के बाद प्रश्न नए मॉक से हट जाता है। After 2 reports the question is removed from new mocks.</p>
            <div className="mt-4 grid gap-2" role="radiogroup">
              {REASONS.map(([k, hi, en]) => (
                <label key={k} className={`ps-report-opt flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${reason === k ? "ps-report-opt-on" : ""}`}>
                  <input type="radio" name={`reason-${qid}`} value={k} checked={reason === k} onChange={() => setReason(k)} className="accent-[#00b8ff]" />
                  <span>
                    {hi} <span className="opacity-60">· {en}</span>
                  </span>
                </label>
              ))}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="क्या गलत है? (वैकल्पिक) · What is wrong? (optional)"
              className="ps-report-note mt-3 w-full rounded-xl border px-3 py-2 text-sm"
            />
            {err ? <p className="mt-2 text-xs text-rose-400">{err}</p> : null}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className="ps-report-cancel flex-1 rounded-xl border px-3 py-3 text-sm font-semibold">
                रद्द · Cancel
              </button>
              <button type="button" onClick={() => void send()} disabled={busy} className="flex-1 rounded-xl bg-gradient-to-r from-[#3cf0ff] to-[#00b8ff] px-3 py-3 text-sm font-bold text-[#03141a] disabled:opacity-60">
                {busy ? "भेज रहे हैं…" : "भेजें · Send"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
