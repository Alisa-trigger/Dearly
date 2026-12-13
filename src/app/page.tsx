import Link from "next/link";
import { DM_Serif_Display, Space_Mono } from "next/font/google";
import { Phones } from "@/features/landing/phones";
import s from "./landing.module.css";

const serif = DM_Serif_Display({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--serif" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--mono" });

export default function HomePage() {
  return (
    <div className={`${s.page} ${serif.variable} ${mono.variable}`}>
      <header className={s.hero}>
        <div className={s.bar}>
          <Link href="/" className={s.word}>Dearly</Link>
          <nav aria-label="Start">
            <Link href="/register">Create an account</Link>
            <Link href="/login">Sign in</Link>
          </nav>
        </div>
        <div className={s.grid}>
          <div>
            <p className={s.kicker}>Welcome to a diary for two —</p>
            <h1 className={s.title}>
              More than a{" "}
              <em>
                diary.
                <svg className={s.ring} viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M20 46C14 18 70 6 118 8c52 2 80 16 78 36-2 22-52 32-106 30C42 72 4 62 8 40c3-14 30-26 62-30" />
                </svg>
              </em>
            </h1>
            <p className={s.lead}>A little world between people. Write privately, write together, and keep what mattered, with a companion that knows only what you share.</p>
            <p className={s.cta}>
              <Link href="/register" className={s.btn}>Create an account</Link>
              <Link href="/login" className={s.ghost}>I have an account</Link>
            </p>
          </div>
          <Phones />
        </div>
      </header>
    </div>
  );
}
