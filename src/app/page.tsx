import Link from "next/link";
import { DM_Serif_Display, Space_Mono } from "next/font/google";
import { Phones } from "@/features/landing/phones";
import { Plan } from "@/features/landing/plan";
import { Reveal } from "@/features/landing/reveal";
import { MindMap } from "@/features/landing/mindmap";
import { Spread } from "@/features/landing/spread";
import s from "./landing.module.css";

const serif = DM_Serif_Display({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--serif" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--mono" });

const PLACES = [
  { n: "01", title: "My Diary", text: "A private journal that only you can read. Pages, photos and a closed book that opens.", bg: "#f6e6c4" },
  { n: "02", title: "Our Diary", text: "An open book where two people write side by side, live, and can pause whenever they like.", bg: "#f2d3ce" },
  { n: "03", title: "Letters", text: "Write what you have not said yet. Once it is sent, it is theirs.", bg: "#e3d7e4" },
  { n: "04", title: "Memory Lane", text: "Walk back through the pages and plans of a year, newest first.", bg: "#d6dfe6" },
  { n: "05", title: "Plans", text: "Birthdays, exams and gentle reminders, kept beside the days they belong to.", bg: "#dce5d5" },
  { n: "06", title: "Companion", text: "A small friend in the corner, and an AI that tells you what it can read.", bg: "#f1d9c6" },
];

const WORDS = ["write privately", "write together", "send a letter", "walk down memory lane", "remember the birthday", "keep the small things"];

const STEPS = [
  { n: "1", title: "Write", text: "Begin with a private page. Nothing leaves it unless you say so." },
  { n: "2", title: "Share on purpose", text: "Invite someone into a shared book, or send a letter. You choose each time." },
  { n: "3", title: "Come back", text: "Plans, reminders and Memory Lane bring the good days back around." },
];

/** Invented characters from the demo world. These are samples, not reviews from real people. */
const VOICES = [
  { text: "I wrote the bread down, and it rose again on the page.", who: "Mira · sample diarist", bg: "#f6e6c4" },
  { text: "Two pages side by side felt like sitting in the same kitchen.", who: "Noor · sample friend", bg: "#f2d3ce" },
  { text: "A letter I could not say out loud finally had somewhere to go.", who: "Nani · sample letter", bg: "#e3d7e4" },
  { text: "It tells me what it can read before it reads anything.", who: "Mira · sample companion note", bg: "#d6dfe6" },
  { text: "The reminder came a day before the birthday. I cried a little.", who: "Noor · sample plan", bg: "#dce5d5" },
  { text: "Walking back through last December, I found us laughing.", who: "Mira · sample memory", bg: "#f1d9c6" },
];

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

      <div className={s.ribbon} aria-hidden="true">
        <div>{[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((word, i) => <span key={i}>{word}</span>)}</div>
      </div>

      <section className={s.inside} aria-labelledby="inside">
        <Reveal><h2 id="inside">Inside<br />Dearly</h2>
        <p>Six places, one small world. You choose what is shared, always on purpose.</p></Reveal>
        <ul className={s.tiles}>
          {PLACES.map((place, i) => (
            <li key={place.title} className={s.tile} style={{ background: place.bg }}>
              <Reveal delay={i * 80} className={s.fill}>
              <small>{place.n}</small>
              <div>
                <h3>{place.title}</h3>
                <p>{place.text}</p>
              </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <Spread />

      <MindMap />

      <Plan />

      <section className={s.steps} aria-labelledby="how">
        <Reveal><h2 id="how">How it <em>goes</em></h2></Reveal>
        <ol className={s.stepList}>
          {STEPS.map((step, i) => (
            <li key={step.n}>
              <Reveal delay={i * 120} className={s.step}>
                <b>{step.n}</b>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.voices} aria-labelledby="voices">
        <header>
          <Reveal>
            <h2 id="voices">Little <em>voices</em></h2>
            <p>Invented characters from our sample world, Mira, Noor and Nani. These are not reviews from real people.</p>
          </Reveal>
        </header>
        {[false, true].map((back) => (
          <div key={String(back)} className={`${s.lane} ${back ? s.back : ""}`} aria-hidden={back}>
            {[...VOICES, ...VOICES].map((voice, i) => (
              <figure key={i} className={s.quote} style={{ background: voice.bg }}>
                <blockquote><p>{voice.text}</p></blockquote>
                <small>{voice.who}</small>
              </figure>
            ))}
          </div>
        ))}
      </section>

      <section className={s.last}>
        <Reveal>
          <h2>Start your <em>first page.</em></h2>
          <p className={`${s.cta}`}>
            <Link href="/register" className={s.btn}>Create an account</Link>
            <Link href="/login" className={s.ghost}>I have an account</Link>
          </p>
        </Reveal>
      </section>

      <footer className={s.foot}>
        <span>Dearly · a little world between people</span>
        <span><Link href="/register">Create an account</Link> · <Link href="/login">Sign in</Link></span>
      </footer>
    </div>
  );
}
