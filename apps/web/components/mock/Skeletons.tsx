export function CardGridSkeleton({ n = 6 }: { n?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="glass p-4">
          <div className="skeleton h-5 w-16" />
          <div className="skeleton mt-3 h-5 w-3/4" />
          <div className="skeleton mt-2 h-3 w-1/2" />
          <div className="skeleton mt-5 h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="glass p-6">
        <div className="skeleton h-8 w-2/3" />
        <div className="skeleton mt-3 h-4 w-1/2" />
        <div className="skeleton mt-6 h-11 w-48" />
      </div>
      <CardGridSkeleton />
    </div>
  );
}
