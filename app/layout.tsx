import type { Metadata } from "next";
import { Inter, Literata } from "next/font/google";
import "./globals.css";

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BookedIn: read together",
  description:
    "Find a book, read it with friends, leave notes on the exact line, and play book games together.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${literata.variable} ${inter.variable} antialiased`}
    >
      <body className="paper min-h-dvh font-sans">{children}</body>
    </html>
  );
}
