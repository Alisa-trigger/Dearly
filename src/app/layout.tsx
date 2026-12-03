import type { Metadata } from "next";
import { Delius, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./books.css";
import "./desk.css";

const note = Delius({ subsets: ["latin"], weight: "400", variable: "--font-note" });
const title = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-title" });

export const metadata: Metadata = {
  title: "Dearly",
  description: "A personal and shared diary with AI companions.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${note.variable} ${title.variable}`}>
      <body>{children}</body>
    </html>
  );
}
