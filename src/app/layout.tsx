import { PortfolioLoader } from "@/components/portfolio-loader";
import type { Metadata } from "next";
import { professionalTitle } from "@/lib/portfolio";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./theme.css";
import { NeuralConstellation } from "@/components/neural-constellation";
import "./professional.css";
import { professionalDescription } from "@/lib/professional-history";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `Dilshan Beligala | ${professionalTitle}`,
  description: professionalDescription,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      data-theme="light"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><PortfolioLoader />{children}<NeuralConstellation /></body>
    </html>
  );
}
