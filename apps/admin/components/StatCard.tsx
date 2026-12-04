import Link from "next/link";

export function StatCard({ label, value, href, tone = "gray" }: { label: string; value: number; href?: string; tone?: "gray" | "green" | "red" | "amber" | "purple" }) {
  const tones = {
    gray: "border-gray-200",
    green: "border-emerald-300",
    red: "border-red-300",
    amber: "border-amber-300",
    purple: "border-purple-300",
  } as const;
  const inner = (
    <div className={`rounded-xl border-2 bg-white p-4 ${tones[tone]}`}>
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
