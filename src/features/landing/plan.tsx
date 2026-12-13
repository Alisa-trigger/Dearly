import Link from "next/link";
import { Reveal } from "./reveal";
import s from "./plan.module.css";

/** Sample plans for an invented week. Nothing here is anyone's real calendar. */
const WEEK = [
  { day: "07 Dec", tag: "Noor's birthday", text: "Bake the cardamom bread. Wrap the small gift. Write the card tonight." },
  { day: "08 Dec", tag: "quiet day", text: "Walk to the market. Two pages in My Diary before bed." },
  { day: "09 Dec", tag: "exam week", text: "Chemistry revision at ten. Reminder: bring the calculator." },
  { day: "10 Dec", tag: "with Mira", text: "Shared book: the long way home, side by side." },
];

const CARDS = [
  { day: "11 Dec", tag: "Mira's day, mostly slow", bg: "#d9784a", dark: false, rows: [["Morning", "Cardamom bread, warm"], ["Afternoon", "Reminder: call Nani"], ["Evening", "A letter, not yet sent"]] },
  { day: "12 Dec", tag: "Plans, gently", bg: "#66703a", dark: false, rows: [["Morning", "Exam: chemistry, room 4"], ["Afternoon", "Walk down Memory Lane"], ["Evening", "Two pages, side by side"]] },
  { day: "13 Dec", tag: "Rest", bg: "#e8bfd0", dark: true, rows: [["Morning", "Sleep in"], ["Afternoon", "Photos from the lake"], ["Evening", "Today's page, kept"]] },
];

export function Plan() {
  return (
    <section className={s.wrap} aria-labelledby="plan">
      <Reveal>
        <h2 id="plan">A week, <em>gently planned</em></h2>
        <p>Birthdays, exams and reminders sit beside the days they belong to, so the week and the diary are one thing.</p>
      </Reveal>
      <Reveal className={s.pair}>
        <div className={`${s.sheet} ${s.quiet}`}>
          <div className={s.top}><h3>Your week</h3><i aria-hidden="true">⋮</i></div>
          <p className={s.sub}>An invented week, to show the page. Your own plans live in Plans.</p>
          <div className={s.cells}>
            {WEEK.map((d, i) => (
              <div key={d.day} className={s.cell} style={{ ["--d" as string]: `${0.2 + i * 0.15}s` }}>
                <h4>{d.day}</h4>
                <small>{d.tag}</small>
                <p>{d.text}</p>
                <span>See the day <b className={s.dot} /></span>
              </div>
            ))}
          </div>
          <div className={s.foot}>
            <Link href="/register" className={s.pillbtn}>Add a plan</Link>
            <Link href="/register" className={`${s.pillbtn} ${s.dark}`}>Keep this week</Link>
          </div>
        </div>

        <div className={`${s.sheet} ${s.bold}`}>
          <div className={s.top}><h3>Your week</h3><i aria-hidden="true">⋮</i></div>
          <p className={s.sub}>The same week, one colour for each day.</p>
          <div className={s.stack}>
            {CARDS.map((c, i) => (
              <div key={c.day} className={`${s.day} ${c.dark ? s.dark : ""}`} style={{ background: c.bg, ["--d" as string]: `${0.3 + i * 0.2}s` }}>
                <h4>{c.day}</h4>
                <small>{c.tag}</small>
                <ul>
                  {c.rows.map(([when, what]) => (
                    <li key={when}><b>{when}</b><span>{what}</span><em>›</em></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className={s.foot}>
            <Link href="/register" className={s.pillbtn}>Edit plans</Link>
            <Link href="/register" className={`${s.pillbtn} ${s.dark}`}>Start your week</Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
