export function StatCard({ label, value, hint, emoji }: { label: string; value: number | string; hint?: string; emoji: string }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-600">{label}</span>
        <span aria-hidden className="text-xl">
          {emoji}
        </span>
      </div>
      <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-orange-100 bg-white p-4">
      <div className="h-4 w-20 rounded bg-gray-200" />
      <div className="mt-3 h-8 w-14 rounded bg-gray-200" />
    </div>
  );
}
