import type { Metadata } from "next";
import { Delius, Fraunces } from "next/font/google";
import { Board } from "./board";

const script = Delius({ subsets: ["latin"], weight: "400", variable: "--font-note" });
const title = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-title" });

export const metadata: Metadata = { title: "Home preview · Dearly" };

/** Design preview of the new home page. Everything on it is made up: it reads no account and no database. */
export default function HomePreviewPage() {
  return (
    <div className={`${script.variable} ${title.variable}`}>
      <Board />
    </div>
  );
}
