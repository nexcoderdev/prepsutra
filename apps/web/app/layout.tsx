import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Noto_Sans_Devanagari, Space_Grotesk } from "next/font/google";
import { SITE_NAME, SITE_SHORT_NAME, SITE_URL } from "@tk/db/pure";
import { MainNav } from "@/components/MainNav";
import { T } from "@/components/T";
import { PREFS_BOOT_SCRIPT } from "@/lib/store";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const display = Space_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-display", weight: ["500", "600", "700"] });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari", "latin"], display: "swap", variable: "--font-devanagari" });

const description =
  "मुफ़्त, असीमित, हर बार नया मॉक टेस्ट — SSC, Railway, Bank, UPSC, Police, TET, Defence. हिंदी + English, पूरा विश्लेषण. Free unlimited bilingual mock tests for every major Indian government exam, plus a directory of free Hindi exam-prep websites.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Free Mock Tests in Hindi & English`, template: `%s | ${SITE_SHORT_NAME}` },
  description,
  applicationName: SITE_SHORT_NAME,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, title: `${SITE_NAME} — Free Mock Tests`, description, locale: "hi_IN", url: SITE_URL },
  twitter: { card: "summary", title: SITE_NAME, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#03050a",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-lang="en" data-theme="dark" suppressHydrationWarning className={`${inter.variable} ${display.variable} ${devanagari.variable}`}>
      <head>
        {/* applies the saved theme + UI language before first paint */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_BOOT_SCRIPT }} />
      </head>
      <body className="font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-ink-900 focus:p-2">
          Skip to content
        </a>
        <header className="ps-site-header sticky top-0 z-30 border-b border-white/5 bg-ink-950/70 backdrop-blur-xl">
          <MainNav siteName={SITE_NAME} />
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
          {children}
        </main>
        <footer className="mt-10 border-t border-white/5">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-slate-400 sm:grid-cols-3">
            <div>
              <p className="font-display text-base font-bold text-white">
                {SITE_NAME}
                <span className="ml-1 text-neon">·</span>
              </p>
              <p className="mt-2">
                <T en="Free mock tests, syllabus and strategy for every exam. Free forever, no login." hi="मुफ़्त मॉक टेस्ट, सिलेबस और रणनीति — हर परीक्षा के लिए। हमेशा मुफ़्त, बिना लॉगिन।" />
              </p>
            </div>
            <nav aria-label="Footer" className="grid grid-cols-2 gap-2">
              <Link href="/mock" className="hover:text-neon">Mock Tests</Link>
              <Link href="/mock/daily" prefetch={false} className="hover:text-neon">Daily Quiz</Link>
              <Link href="/syllabus" className="hover:text-neon">Syllabus</Link>
              <Link href="/strategy" className="hover:text-neon">Strategy</Link>
              <Link href="/websites" className="hover:text-neon">Websites</Link>
              <Link href="/deleted-websites" className="hover:text-neon">Dead sites</Link>
            </nav>
            <div className="space-y-2 text-xs">
              <p>
                <T
                  en="AI-written questions are labelled “AI · PYQ pattern” and program-generated ones “Practice · generated”; real PYQs always show their year and source. Verify pattern and syllabus with the official notification."
                  hi="AI से बने प्रश्न “AI · PYQ pattern” और प्रोग्राम से बने “Practice · generated” लेबल के साथ दिखते हैं; असली PYQ केवल वर्ष व स्रोत के साथ। पैटर्न व सिलेबस आधिकारिक अधिसूचना से सत्यापित करें।"
                />
              </p>
              <p>Website directory: we only keep links and short descriptions — content belongs to the respective sites.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
