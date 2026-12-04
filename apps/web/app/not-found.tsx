import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl bg-white p-10 text-center shadow-sm">
      <p aria-hidden className="text-5xl">
        🧭
      </p>
      <h1 className="mt-4 text-2xl font-bold">पेज नहीं मिला · Page not found</h1>
      <Link href="/websites" className="mt-6 inline-block rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white">
        Browse websites
      </Link>
    </div>
  );
}
