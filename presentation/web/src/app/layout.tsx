import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Automated Code Review and Program Repair — CS 4212 Final Project",
  description:
    "Presentation deck for Abdoullah Ndao's CS 4212 Deep Learning final project: an ambiguity-aware reviewer for LLM-generated program repairs.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
