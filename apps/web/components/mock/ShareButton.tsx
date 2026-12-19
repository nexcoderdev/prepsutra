"use client";

import { useState } from "react";

export function ShareButton({ path, title, className = "btn-ghost" }: { path: string; title: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        try {
          if (navigator.share) await navigator.share({ title, url });
          else {
            await navigator.clipboard.writeText(url);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          }
        } catch {
          // user cancelled
        }
      }}
    >
      {done ? "लिंक कॉपी हुआ ✓" : "शेयर करें · Share mock"}
    </button>
  );
}
