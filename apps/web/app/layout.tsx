import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { SITE_NAME, SITE_SHORT_NAME, SITE_URL } from "@tk/db/pure";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari", "latin"], display: "swap", variable: "--font-devanagari" });

const description =
  "हिंदी प्रतियोगी परीक्षाओं की तैयारी के लिए मुफ्त वेबसाइटों की सूची — mock tests, व्याकरण, current affairs, previous year papers, typing. Free Hindi exam-prep websites, checked daily.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Free Hindi Exam Prep Websites`, template: `%s | ${SITE_SHORT_NAME}` },
  description,
  applicationName: SITE_SHORT_NAME,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description, locale: "hi_IN", url: SITE_URL },
  twitter: { card: "summary", title: SITE_NAME, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ea580c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${inter.variable} ${devanagari.variable}`}>
      <body className="min-h-screen font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:p-2">
          Skip to content
        </a>
        <header className="sticky top-0 z-20 border-b border-orange-100 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label="Main">
            <Link href="/" className="text-lg font-bold text-brand-700">
              {SITE_NAME}
            </Link>
            <div className="flex gap-4 text-sm font-medium text-gray-700">
              <Link href="/websites" className="hover:text-brand-600">
                Websites
              </Link>
              <Link href="/deleted-websites" className="hover:text-brand-600">
                Dead sites
              </Link>
            </div>
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
          {children}
        </main>
        <footer className="border-t border-orange-100 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-gray-500">
            <p>
              {SITE_NAME} lists independent free Hindi exam-prep websites. Paid/original platforms are excluded, and every
              listed site is health-checked automatically.
            </p>
            <p className="mt-1">हम केवल लिंक और छोटा विवरण रखते हैं — सामग्री संबंधित वेबसाइटों की है।</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
