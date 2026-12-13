import Image from "next/image";
import { Reveal } from "./reveal";
import s from "./spread.module.css";

const Tick = ({ d }: { d: string }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 11l5 5L18 3" pathLength="1" style={{ ["--d" as string]: d }} /></svg>
);

/** A scrapbook planner spread, drawn in code. The words are invented samples. */
export function Spread() {
  return (
    <section className={s.wrap} aria-labelledby="pages">
      <Reveal>
        <h2 id="pages">Pages that feel <em>handmade</em></h2>
        <p>A week on one side, the story of it on the other. Tape, ticks, little drawings and the things you want to remember.</p>
        <div className={s.chips}><span>Weekly pages</span><span>Handwriting</span><span>Stickers</span><span>Photos</span></div>
      </Reveal>

      <Reveal className={s.book}>
        <div className={s.leaf}>
          <div className={s.days}>
            <div className={s.day}>
              <b>Monday</b>
              <span className={`${s.hand} ${s.hl}`} style={{ ["--d" as string]: "0.4s" }}>slow morning</span>
              <ul className={s.list}>
                <li><span className={s.box}><Tick d="1s" /></span>brunch time!</li>
                <li><span className={s.box}><Tick d="1.3s" /></span>go for a walk</li>
              </ul>
            </div>
            <div className={s.day}>
              <b>Tuesday</b>
              <ul className={s.list}>
                <li><span className={s.box} />check my stuff</li>
                <li><span className={s.box} />pack my bag</li>
                <li><span className={s.box} />buy some snacks</li>
              </ul>
              <span className={`${s.tag} ${s.pop}`} style={{ ["--d" as string]: "0.9s" }}>Reminder: leave 1 hour early</span>
            </div>
            <div className={s.day}>
              <b>Wednesday</b>
              <p className={s.quiet}>life&apos;s tough,<br />take a break.</p>
            </div>
            <div className={s.day}>
              <b>Thursday</b>
              <span className={`${s.script}`}>make it happen</span>
              <p className={s.list}><span className={`${s.hl} ${s.sun}`} style={{ ["--d" as string]: "0.8s" }}>High priority</span></p>
              <ul className={s.list}><li>review project budget</li><li>paginate my files</li></ul>
              <p className={s.list}><span className={`${s.hl}`} style={{ ["--d" as string]: "1.1s" }}>Low priority</span></p>
            </div>
            <div className={s.day}>
              <b>Friday</b>
              <p className={s.list}><span className={`${s.hl} ${s.pink}`} style={{ ["--d" as string]: "1s" }}>important</span></p>
              <ul className={s.list}><li>review logo on A4</li><li>save files as pdf</li><li>submit on jotform</li></ul>
            </div>
            <div className={s.day}>
              <b>Saturday</b>
              <div className={s.card}>to-do<strong>do laundry</strong><span className={s.box} style={{ display: "inline-block", marginTop: 4 }}><Tick d="1.4s" /></span></div>
            </div>
            <div className={`${s.day} ${s.wide}`}>
              <b>Sunday</b>
              <span className={s.find}>Find rest</span>
              <svg viewBox="0 0 160 12" style={{ width: 150, display: "block" }} aria-hidden="true"><path className={s.draw} pathLength="1" style={{ ["--d" as string]: "1.2s" }} d="M2 8C20 2 30 12 50 6s30 4 50-2 40 6 58 0" fill="none" stroke="#2b2a22" strokeWidth="2.4" strokeLinecap="round" /></svg>
            </div>
          </div>
        </div>

        <div className={s.leaf}>
          <i className={`${s.pin} ${s.pop}`} style={{ ["--d" as string]: "0.3s" }} />
          <figure className={s.photo}>
            <i className={s.washi} />
            <Image src="/landing/book.webp" alt="The open diary in Dearly: a ruled page with a date on the left and a written entry on the right." width={1368} height={912} sizes="(max-width: 860px) 90vw, 560px" />
          </figure>
          <svg className={s.arrow} style={{ left: "2%", top: "10rem" }} viewBox="0 0 40 60" aria-hidden="true"><path className={s.draw} pathLength="1" style={{ ["--d" as string]: "0.8s" }} d="M30 56C6 46 8 20 22 6M22 6l-9 5M22 6l1 11" /></svg>
          <span className={`${s.circled} ${s.pop}`} style={{ ["--d" as string]: "0.9s" }}>
            Weekly<br />notes
            <svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path className={s.draw} pathLength="1" style={{ ["--d" as string]: "1.1s" }} d="M12 28C4 10 40 2 62 4c30 2 40 14 34 28-6 14-42 16-68 12C10 41 4 34 14 24" /></svg>
          </span>
          <p className={s.story}>A real page from the diary, with invented words. It was a long week, and the bread rose anyway. I kept the recipe. I kept the crumbs too.</p>
          <p className={s.big}>Appreciate<br />everything.</p>
        </div>
      </Reveal>
      <p className={s.note}>A preview of the page style we are growing into. Stickers you can place yourself are still being built; today you can type emoji into a page.</p>
    </section>
  );
}
