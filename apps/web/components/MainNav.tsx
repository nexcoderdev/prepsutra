"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { T } from "./T";
import { applyUiLang, applyUiTheme, getLang, getUiTheme, setLang, setUiTheme, UI_THEMES, type Lang, type UiTheme } from "@/lib/store";

const LINKS = [
  { href: "/mock", en: "Mock Tests", hi: "मॉक टेस्ट" },
  { href: "/syllabus", en: "Syllabus", hi: "सिलेबस" },
  { href: "/strategy", en: "Strategy", hi: "रणनीति" },
  { href: "/websites", en: "Websites", hi: "वेबसाइटें" },
] as const;

function LangToggle({ lang, onChange, className = "" }: { lang: Lang; onChange: (l: Lang) => void; className?: string }) {
  return (
    <div className={`ps-seg ${className}`} role="group" aria-label="Language / भाषा">
      <button type="button" aria-pressed={lang === "en"} onClick={() => onChange("en")} className={lang === "en" ? "ps-seg-on" : ""}>
        EN
      </button>
      <button type="button" aria-pressed={lang === "hi"} onClick={() => onChange("hi")} className={lang === "hi" ? "ps-seg-on" : ""} lang="hi">
        हिं
      </button>
    </div>
  );
}

function ThemePicker({ theme, onChange, className = "" }: { theme: UiTheme; onChange: (t: UiTheme) => void; className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`} role="radiogroup" aria-label="Theme">
      {UI_THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={theme === t.id}
          title={t.en}
          aria-label={`${t.en} theme`}
          onClick={() => onChange(t.id)}
          className={`ps-swatch ${theme === t.id ? "ps-swatch-on" : ""}`}
          style={{ background: t.swatch }}
        />
      ))}
    </div>
  );
}

export function MainNav({ siteName }: { siteName: string }) {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setTheme] = useState<UiTheme>("dark");
  const active = (href: string) => path === href || path.startsWith(`${href}/`);

  useEffect(() => {
    setMounted(true);
    setLangState(getLang());
    setTheme(getUiTheme());
  }, []);

  // close on navigation
  useEffect(() => setOpen(false), [path]);

  // lock page scroll behind the open menu; Escape closes it
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prev = { h: html.style.overflow, b: body.style.overflow, t: body.style.touchAction };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.touchAction = "none";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev.h;
      body.style.overflow = prev.b;
      body.style.touchAction = prev.t;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const changeLang = (l: Lang) => {
    setLangState(l);
    setLang(l);
    applyUiLang(l);
  };
  const changeTheme = (t: UiTheme) => {
    setTheme(t);
    setUiTheme(t);
    applyUiTheme(t);
  };

  const menu = (
    <div id="mobile-nav" className="ps-mobile-menu md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="font-display text-lg font-bold text-white">{siteName}</span>
        <button type="button" className="ps-menu-close" onClick={() => setOpen(false)} aria-label="Close menu">
          ✕
        </button>
      </div>
      <div className="grid gap-1 overflow-y-auto px-3 pb-6">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={`ps-mobile-link ${active(l.href) ? "ps-mobile-link-on" : ""}`}>
            <T en={l.en} hi={l.hi} />
          </Link>
        ))}
        <Link href="/mock/daily" prefetch={false} onClick={() => setOpen(false)} className="ps-mobile-cta mt-2">
          <T en="Free Daily Quiz" hi="आज की फ्री क्विज़" />
        </Link>
        <div className="ps-menu-box mt-5 grid gap-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">
              <T en="Language" hi="भाषा" />
            </span>
            <LangToggle lang={lang} onChange={changeLang} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">
              <T en="Theme" hi="थीम" />
            </span>
            <ThemePicker theme={theme} onChange={changeTheme} />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label="Main">
      <Link href="/" className="group flex items-center gap-2">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-neon to-neon-2 font-display text-sm font-black text-ink-950 shadow-glow-sm">
          {siteName.slice(0, 1)}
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
            <T en={l.en} hi={l.hi} />
          </Link>
        ))}
        <Link href="/mock/daily" prefetch={false} className="btn-primary ml-2 !min-h-0 !py-2">
          <T en="Daily Quiz" hi="आज की क्विज़" />
        </Link>
        <LangToggle lang={lang} onChange={changeLang} className="ml-2" />
        <ThemePicker theme={theme} onChange={changeTheme} className="ml-2" />
      </div>
      <div className="flex items-center gap-2 md:hidden">
        <LangToggle lang={lang} onChange={changeLang} />
        <button type="button" className="btn-ghost !min-h-[40px] !px-3" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)}>
          <span className="sr-only">Menu</span>
          <span aria-hidden>☰</span>
        </button>
      </div>
      {/* Portal: the sticky header uses backdrop-filter, which would otherwise trap a fixed overlay inside it. */}
      {open && mounted ? createPortal(menu, document.body) : null}
    </nav>
  );
}
