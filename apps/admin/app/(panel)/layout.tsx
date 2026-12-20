import Link from "next/link";
import { redirect } from "next/navigation";
import { SITE_SHORT_NAME, SITE_URL } from "@tk/db/pure";
import { getAdminSession, signOut } from "@/lib/auth";

export const dynamic = "force-dynamic";

const NAV = [
  ["/", "Dashboard"],
  ["/websites", "Websites"],
  ["/flagged", "Flagged (review)"],
  ["/blocklist", "Blocklist"],
  ["/settings", "Settings"],
  ["/queries", "Queries"],
  ["/bank", "Mock bank"],
  ["/questions", "Questions"],
  ["/reports", "Reports"],
  ["/pyq", "PYQ import"],
  ["/channels", "Video channels"],
] as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/login");
  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold text-orange-700">{SITE_SHORT_NAME} · Admin</span>
            <nav className="flex flex-wrap gap-3 text-sm font-medium text-gray-700">
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} className="hover:text-orange-700">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:underline">
              Public site ↗
            </a>
            <span className="text-gray-500">{session.user.email}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-50">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
