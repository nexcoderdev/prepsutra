import Link from "next/link";

export default function NotFound() {
  return (
    <div className="glass mx-auto max-w-lg p-10 text-center">
      <p aria-hidden className="text-5xl">
        🧭
      </p>
      <h1 className="mt-4 font-display text-2xl font-bold text-white">पेज नहीं मिला · Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">यह मॉक या पेज मौजूद नहीं है। This mock or page does not exist.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/mock" className="btn-primary">
          मॉक टेस्ट · Mock tests
        </Link>
        <Link href="/websites" className="btn-ghost">
          Browse websites
        </Link>
      </div>
    </div>
  );
}
