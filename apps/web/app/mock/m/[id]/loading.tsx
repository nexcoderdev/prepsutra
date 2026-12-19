export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950" aria-busy="true">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-neon border-t-transparent" />
        <p className="mt-4 text-sm text-slate-300">मॉक लोड हो रहा है… Loading your mock</p>
      </div>
    </div>
  );
}
