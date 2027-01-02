import { cssVariables } from "@fieldops/design-tokens";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "FieldOps", template: "%s · FieldOps" },
  // A private workspace: keep it out of search results.
  robots: { index: false, follow: false },
  description: "Assign, dispatch and track field work. A portfolio project with fictional data.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} style={cssVariables() as CSSProperties}>
      <body>{children}</body>
    </html>
  );
}
