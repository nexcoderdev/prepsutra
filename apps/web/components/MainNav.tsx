"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/mock", en: "Mock Tests", hi: "मॉक टेस्ट" },
  { href: "/syllabus", en: "Syllabus", hi: "सिलेबस" },
  { href: "/strategy", en: "Strategy", hi: "रणनीति" },
  { href: "/websites", en: "Websites", hi: "वेबसाइटें" },
] as const;

export function MainNav({ siteName }: { siteName: string }) {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label="Main">
      <Link href="/" className="group flex items-center gap-2" onClick={() => setOpen(false)}>
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-neon to-neon-2 font-display text-sm font-black text-ink-950 shadow-glow-sm">
          PS
        </span>
        <span className="font-display text-lg font-bold tracking-tight text-white group-hover:text-neon">{siteName}</span>
      </Link>
      <div className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${active(l.href) ? "bg-neon/10 text-neon" : "text-slate-300 hover:text-white"}`}
          >
            {l.hi} <span className="text-xs opacity-60">· {l.en}</span>
          </Link>
        ))}
        <Link href="/mock/daily" prefetch={false} className="btn-primary ml-2 !min-h-0 !py-2">
          आज की क्विज़
        </Link>
      </div>
      <button
        type="button"
        className="btn-ghost !min-h-[40px] !px-3 md:hidden"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">Menu</span>
        <span aria-hidden>{open ? "✕" : "☰"}</span>
      </button>
      {open ? (
        <div id="mobile-nav" className="glass absolute left-3 right-3 top-[60px] z-40 grid gap-1 p-2 md:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`rounded-xl px-4 py-3 text-base ${active(l.href) ? "bg-neon/10 text-neon" : "text-slate-200"}`}
            >
              {l.hi} <span className="text-sm opacity-60">· {l.en}</span>
            </Link>
          ))}
          <Link href="/mock/daily" prefetch={false} onClick={() => setOpen(false)} className="btn-primary mt-1">
            आज की फ्री क्विज़ · Daily Quiz
          </Link>
        </div>
      ) : null}
    </nav>
  );
}
