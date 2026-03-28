import type { Metadata } from "next";
import { Cormorant_Garamond, Raleway } from "next/font/google";
import "./globals.css";

const cormorantGaramond = Cormorant_Garamond({
  weight: ["300", "400", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  subsets: ["latin"],
});

const raleway = Raleway({
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sleep Music Generator",
  description:
    "Generative ambient music for deep sleep, lucid dreaming, and meditation. Five modal moods, infinite variation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${raleway.variable} h-full dark`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
