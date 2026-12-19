export function StatCard({ label, value, hint, emoji }: { label: string; value: number | string; hint?: string; emoji: string }) {
  return (
    <div className="glass p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">{label}</span>
        <span aria-hidden className="text-xl">
          {emoji}
        </span>
      </div>
      <p className="mt-2 text-3xl font-bold tabular-nums text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="glass p-4">
      <div className="h-4 w-20 skeleton" />
      <div className="mt-3 h-8 w-14 skeleton" />
    </div>
  );
}
