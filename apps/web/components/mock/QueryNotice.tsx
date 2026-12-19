"use client";

import { useSearchParams } from "next/navigation";

/** Shows a notice when a no-JS form post redirected back with ?empty=1 / ?error=1 (keeps the exam page static). */
export function QueryNotice() {
  const p = useSearchParams();
  if (p.get("empty")) return <p className="mt-3 text-sm text-amber-300">प्रश्न बैंक अभी तैयार हो रहा है। The bank for this exam is still being built — try again shortly.</p>;
  if (p.get("error")) return <p className="mt-3 text-sm text-rose-300">सर्वर व्यस्त है, कृपया दोबारा कोशिश करें। Server busy, please retry.</p>;
  return null;
}
