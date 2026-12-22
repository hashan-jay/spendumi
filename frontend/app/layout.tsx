import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeBoot } from "@/components/ThemeBoot";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Spendumi — Personal Finance Tracker",
  description: "Track accounts, budgets, cash flow, bills, and goals in one calm money workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <ThemeBoot />
        {children}
      </body>
    </html>
  );
}
