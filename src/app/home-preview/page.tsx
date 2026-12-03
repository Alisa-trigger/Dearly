import type { Metadata } from "next";
import { Board } from "./board";

export const metadata: Metadata = { title: "Home preview · Dearly" };

/** Design preview of the new home page. Everything on it is made up: it reads no account and no database. */
export default function HomePreviewPage() {
  return <Board />;
}
