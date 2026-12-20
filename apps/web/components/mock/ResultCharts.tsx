/** Pure-SVG charts for the result page (server components, no JS shipped). */
import { fmtDur } from "./labels";

export function ScoreRing({ pct, label, sub }: { pct: number; label: string; sub: string }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, pct));
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 drop-shadow-[0_0_18px_rgba(0,184,255,0.35)]" role="img" aria-label={`${label}: ${Math.round(v)}%`}>
      <defs>
        <linearGradient id="ring-g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#3cf0ff" />
          <stop offset="1" stopColor="#00b8ff" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="11" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ring-g)" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      <text x="60" y="62" textAnchor="middle" className="fill-white font-display text-[24px] font-bold">
        {Math.round(v)}%
      </text>
      <text x="60" y="80" textAnchor="middle" className="fill-slate-400 text-[9px]">
        {sub}
      </text>
    </svg>
  );
}

/** Correct / wrong / skipped as one stacked bar with a legend. */
export function OutcomeBar({ correct, wrong, skipped }: { correct: number; wrong: number; skipped: number }) {
  const total = Math.max(1, correct + wrong + skipped);
  const w = (n: number) => (n / total) * 100;
  return (
    <div>
      <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="h-2.5 w-full overflow-hidden rounded-full" role="img" aria-label={`${correct} correct, ${wrong} wrong, ${skipped} skipped`}>
        <rect x="0" y="0" width="100" height="6" fill="rgba(255,255,255,0.08)" />
        <rect x="0" y="0" width={w(correct)} height="6" fill="#34d399" />
        <rect x={w(correct)} y="0" width={w(wrong)} height="6" fill="#fb7185" />
      </svg>
    </div>
  );
}

export interface SectionRow {
  id: string;
  name: string;
  nameHi: string;
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy: number;
  timeSec: number;
  idealSec: number;
  qualifying: boolean;
}

/** Accuracy and time-vs-ideal per section, as horizontal bars (fits 393px). */
export function SectionBars({ rows }: { rows: SectionRow[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {rows.map((s) => {
        const scorePct = s.maxScore ? Math.max(0, (s.score / s.maxScore) * 100) : 0;
        const timeMax = Math.max(s.timeSec, s.idealSec, 1);
        return (
          <li key={s.id} className="glass p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{s.nameHi}</p>
                <p className="truncate text-xs text-slate-400">
                  {s.name}
                  {s.qualifying ? " · qualifying" : ""}
                </p>
              </div>
              <p className="shrink-0 font-display text-lg font-bold tabular-nums text-white">
                {Number.isInteger(s.score) ? s.score : s.score.toFixed(2)}
                <span className="text-xs font-medium text-slate-400">/{s.maxScore}</span>
              </p>
            </div>
            <svg viewBox="0 0 100 22" className="mt-3 w-full" role="img" aria-label={`Score ${Math.round(scorePct)}%, accuracy ${s.accuracy}%`}>
              <text x="0" y="5" className="fill-slate-400 text-[4px]">
                Score {Math.round(scorePct)}%
              </text>
              <rect x="0" y="7" width="100" height="3.2" rx="1.6" fill="rgba(255,255,255,0.08)" />
              <rect x="0" y="7" width={scorePct} height="3.2" rx="1.6" fill="url(#sb-g)" />
              <text x="0" y="17" className="fill-slate-400 text-[4px]">
                Accuracy {s.accuracy}%
              </text>
              <rect x="0" y="19" width="100" height="3" rx="1.5" fill="rgba(255,255,255,0.08)" />
              <rect x="0" y="19" width={s.accuracy} height="3" rx="1.5" fill={s.accuracy >= 70 ? "#34d399" : s.accuracy >= 40 ? "#fbbf24" : "#fb7185"} />
              <defs>
                <linearGradient id="sb-g" x1="0" x2="1">
                  <stop offset="0" stopColor="#3cf0ff" />
                  <stop offset="1" stopColor="#00b8ff" />
                </linearGradient>
              </defs>
            </svg>
            <div className="mt-2 flex items-center gap-3 text-xs tabular-nums">
              <span className="text-emerald-300">✓ {s.correct}</span>
              <span className="text-rose-300">✗ {s.wrong}</span>
              <span className="text-slate-400">– {s.skipped}</span>
              <span className="ml-auto text-slate-300">
                ⏱ {fmtDur(s.timeSec)}
                <span className="text-slate-500"> / {fmtDur(s.idealSec)}</span>
              </span>
            </div>
            <svg viewBox="0 0 100 3" preserveAspectRatio="none" className="mt-1 h-1 w-full" aria-hidden>
              <rect x="0" y="0" width={(s.idealSec / timeMax) * 100} height="3" fill="rgba(148,163,184,0.35)" />
              <rect x="0" y="0" width={(s.timeSec / timeMax) * 100} height="1.6" fill={s.timeSec > s.idealSec * 1.2 ? "#fbbf24" : "#3cf0ff"} />
            </svg>
          </li>
        );
      })}
    </ul>
  );
}

export interface QTime {
  n: number;
  timeSec: number;
  idealSec: number;
  status: "correct" | "wrong" | "skipped" | "review";
}

/** Time spent on every question (bar colour = outcome), with the ideal time as a dashed line. */
export function TimeStrip({ items }: { items: QTime[] }) {
  const n = Math.max(1, items.length);
  const W = 320;
  const H = 90;
  const maxT = Math.max(30, ...items.map((i) => i.timeSec), ...items.map((i) => i.idealSec));
  const bw = W / n;
  const avgIdeal = items.reduce((s, i) => s + i.idealSec, 0) / n;
  const y = (t: number) => H - (Math.min(t, maxT) / maxT) * (H - 8);
  const colour = { correct: "#34d399", wrong: "#fb7185", skipped: "rgba(148,163,184,0.55)", review: "#38bdf8" } as const;
  return (
    <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full" role="img" aria-label="Time per question">
      {items.map((it, i) => (
        <rect key={it.n} x={i * bw + bw * 0.12} y={y(it.timeSec)} width={Math.max(0.8, bw * 0.76)} height={Math.max(0.5, H - y(it.timeSec))} rx={Math.min(2, bw * 0.3)} fill={colour[it.status]}>
          <title>{`Q${it.n}: ${fmtDur(it.timeSec)} (ideal ${fmtDur(it.idealSec)})`}</title>
        </rect>
      ))}
      <line x1="0" x2={W} y1={y(avgIdeal)} y2={y(avgIdeal)} stroke="#e2e8f0" strokeOpacity="0.55" strokeDasharray="3 3" strokeWidth="0.8" />
      <text x={W - 2} y={y(avgIdeal) - 2} textAnchor="end" className="fill-slate-300 text-[7px]">
        ideal ≈ {fmtDur(avgIdeal)}
      </text>
      <text x="0" y={H + 11} className="fill-slate-500 text-[7px]">
        Q1
      </text>
      <text x={W} y={H + 11} textAnchor="end" className="fill-slate-500 text-[7px]">
        Q{n}
      </text>
    </svg>
  );
}

/** Accuracy by difficulty as three small columns. */
export function DifficultyColumns({ rows }: { rows: Array<{ label: string; correct: number; total: number }> }) {
  return (
    <svg viewBox="0 0 150 78" className="w-full max-w-[260px]" role="img" aria-label="Accuracy by difficulty">
      {rows.map((r, i) => {
        const pct = r.total ? (r.correct / r.total) * 100 : 0;
        const h = (pct / 100) * 42;
        const x = 12 + i * 48;
        return (
          <g key={r.label}>
            <rect x={x} y={14} width="26" height="42" rx="4" fill="rgba(255,255,255,0.06)" />
            <rect x={x} y={56 - h} width="26" height={h} rx="4" fill={["#34d399", "#fbbf24", "#fb7185"][i]} />
            <text x={x + 13} y={Math.max(9, 52 - h)} textAnchor="middle" className="fill-white text-[8px] font-bold">
              {r.total ? `${Math.round(pct)}%` : "—"}
            </text>
            <text x={x + 13} y={66} textAnchor="middle" className="fill-slate-300 text-[7px]">
              {r.label}
            </text>
            <text x={x + 13} y={75} textAnchor="middle" className="fill-slate-500 text-[6px]">
              {r.correct}/{r.total}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
