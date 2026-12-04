import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { SITE_SHORT_NAME } from "@tk/db/pure";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari", "latin"], display: "swap", variable: "--font-devanagari" });

export const metadata: Metadata = {
  title: { default: `${SITE_SHORT_NAME} Admin`, template: `%s · ${SITE_SHORT_NAME} Admin` },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${inter.variable} ${devanagari.variable}`}>
      <body className="min-h-screen bg-gray-50 font-sans text-gray-900">{children}</body>
    </html>
  );
}
