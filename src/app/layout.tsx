import type { Metadata } from "next";
import { Cormorant_Garamond, Nunito_Sans, Patrick_Hand } from "next/font/google";
import "./globals.css";
import "./books.css";
import "./desk.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});
const body = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito" });
const hand = Patrick_Hand({ subsets: ["latin"], weight: "400", variable: "--font-hand-face" });

export const metadata: Metadata = {
  title: "Dearly",
  description: "A personal and shared diary with AI companions.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
