import type { Metadata } from "next";
import localFont from "next/font/local";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

// Fonts are self-hosted from npm packages, so neither `next dev` nor the
// Vercel build has to download anything from Google Fonts.
//
// IBM Plex Sans: an open-source, engineered grotesque made for software and
// documents; reads well at small sizes and has clear figures for amounts.
const plex = localFont({
  src: "../node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2",
  variable: "--font-plex",
  weight: "100 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Receiptry",
  description: "Invoice Review Workbench",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plex.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
