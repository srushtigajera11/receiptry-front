import type { Metadata } from "next";
import localFont from "next/font/local";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

// Fonts are self-hosted from npm packages, so neither `next dev` nor the
// Vercel build has to download anything from Google Fonts.
//
// Jost: an open-source geometric sans in the Futura tradition — bold display
// words and tracked uppercase labels, matching the brand reference.
const jost = localFont({
  src: "../node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2",
  variable: "--font-jost",
  weight: "100 900",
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
      className={`${jost.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
