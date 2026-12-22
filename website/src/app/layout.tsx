import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Larry | AI Legal Research Assistant for Lawyers & Law Firms",
  description:
    "Larry is an AI-powered legal research assistant built for Canadian lawyers and law firms. Instant case law from CanLII, Charter analysis, document drafting, deadline tracking — with verified citations, never hallucinated.",
  keywords: [
    "legal research",
    "AI lawyer",
    "law firm",
    "Ontario",
    "Canadian law",
    "case law",
    "CanLII",
    "Charter",
    "legal assistant",
    "litigation",
    "court forms",
  ],
  openGraph: {
    title: "Larry | AI Legal Research Assistant for Lawyers & Law Firms",
    description:
      "AI-powered legal research that saves hours per file. Verified case law, IRAC memos, document drafting, and deadline tracking — built for Canadian legal practitioners.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
