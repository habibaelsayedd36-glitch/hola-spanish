import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Baloo_Bhaijaan_2, Nunito } from "next/font/google";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const ar = Baloo_Bhaijaan_2({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-ar",
  display: "swap",
});

const lt = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-lt",
  display: "swap",
});

export const metadata: Metadata = {
  title: "هولا — تعلّم الإسباني",
  description:
    "تطبيق تفاعلي لتعلّم اللغة الإسبانية: دروس، قواعد، نطق، تصريف أفعال، قصص، محادثات، كتابة، ومراجعة متباعدة.",
  appleWebApp: { capable: true, title: "هولا", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#7a5cfa" },
    { media: "(prefers-color-scheme: dark)", color: "#14121d" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${ar.variable} ${lt.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-paper text-ink antialiased selection:bg-brand-soft">
        {children}
      </body>
    </html>
  );
}
