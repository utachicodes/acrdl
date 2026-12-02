import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "acrdl · Ambiguity-aware code review",
    template: "%s · acrdl",
  },
  description:
    "Interactive testing platform for acrdl: an ambiguity-aware reviewer for LLM-generated program repairs.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <SiteNav />
          <main className="main container">{children}</main>
          <footer className="site-footer">
            <div className="container footer-inner">
              <span>Abdoullah Ndao · CS 4212 · Deep Learning final project</span>
              <Link href="https://github.com/utachicodes/acrdl" target="_blank" rel="noreferrer">
                Source repository ↗
              </Link>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
