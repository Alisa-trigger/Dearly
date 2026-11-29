import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dearly",
  description: "A personal and shared diary with AI companions.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
