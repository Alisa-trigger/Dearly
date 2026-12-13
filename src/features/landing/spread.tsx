import { Reveal } from "./reveal";
import s from "./spread.module.css";

const Tick = ({ d }: { d: string }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 11l5 5L18 3" pathLength="1" style={{ ["--d" as string]: d }} /></svg>
);

function Sakura({ style }: { style: React.CSSProperties }) {
  return (
    <svg className={`${s.sakura} ${s.drift}`} style={style} viewBox="0 0 40 40" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((r) => (
        <path key={r} transform={`rotate(${r} 20 20)`} d="M20 20C13 14 14 5 20 3c6 2 7 11 0 17z" fill="#f7c4d0" stroke="#e79bb0" strokeWidth="0.8" />
      ))}
      <circle cx="20" cy="20" r="2.2" fill="#e0527a" />
    </svg>
  );
}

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
              <svg className={`${s.pop} ${s.bob}`} style={{ ["--d" as string]: "0.7s", position: "absolute", right: 8, bottom: 8, width: 52 }} viewBox="0 0 48 48" aria-hidden="true">
                <path d="M10 22h24v12a8 8 0 01-8 8h-8a8 8 0 01-8-8z" fill="#fff" stroke="#2b2a22" strokeWidth="2" />
                <path d="M34 25h3a4 4 0 010 9h-3" fill="none" stroke="#2b2a22" strokeWidth="2" />
                <path d="M16 18c-2-3 2-4 0-8M23 18c-2-3 2-4 0-8" fill="none" stroke="#2b2a22" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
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
              <p className={`${s.blob} ${s.pop}`} style={{ ["--d" as string]: "0.6s" }}>life&apos;s tough, take a break</p>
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
          <div className={s.photo}>
            <i className={s.washi} />
            <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="160" height="90" fill="#d9c9b3" />
              <rect x="10" y="8" width="60" height="44" fill="#b7cbd9" stroke="#6a5a4a" strokeWidth="3" />
              <path d="M10 30h60M40 8v44" stroke="#6a5a4a" strokeWidth="2" />
              <rect x="82" y="12" width="68" height="62" fill="#a78a6c" />
              {[0, 1, 2, 3].map((i) => <rect key={i} x={86 + i * 16} y={18} width="12" height={40 - (i % 2) * 8} fill={["#d98b7a", "#7a9a86", "#e6c36a", "#8a7aa8"][i]} />)}
              <rect x="0" y="62" width="160" height="28" fill="#8f7355" />
              <rect x="20" y="52" width="46" height="12" rx="2" fill="#efe3c9" />
              <circle cx="96" cy="70" r="5" fill="#f4e7c8" />
            </svg>
          </div>
          <svg className={`${s.arrow}`} style={{ left: "2%", top: "9rem" }} viewBox="0 0 40 60" aria-hidden="true"><path className={s.draw} pathLength="1" style={{ ["--d" as string]: "0.8s" }} d="M30 56C6 46 8 20 22 6M22 6l-9 5M22 6l1 11" /></svg>
          <span className={`${s.circled} ${s.pop}`} style={{ ["--d" as string]: "0.9s" }}>
            Weekly<br />notes
            <svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path className={s.draw} pathLength="1" style={{ ["--d" as string]: "1.1s" }} d="M12 28C4 10 40 2 62 4c30 2 40 14 34 28-6 14-42 16-68 12C10 41 4 34 14 24" /></svg>
          </span>
          <p className={s.story}>It was a bit stressful with finishing up my graphic project on time, but I made it through. I kept the recipe, I kept the crumbs too, and it was worth every late night.</p>
          <span className={s.label}>Meal plan</span>
          <div className={s.foods}>
            <svg className={`${s.pop} ${s.bob}`} style={{ ["--d" as string]: "1s" }} viewBox="0 0 80 60" aria-hidden="true">
              <ellipse cx="40" cy="30" rx="34" ry="26" fill="#f3e6d0" stroke="#2b2a22" strokeWidth="2" />
              <ellipse cx="40" cy="28" rx="26" ry="18" fill="#e9a65a" />
              <path d="M18 26c8-6 16 4 26-2s14 2 20-2" stroke="#fbe9b8" strokeWidth="3" fill="none" strokeLinecap="round" />
              <circle cx="46" cy="24" r="7" fill="#fff" stroke="#2b2a22" strokeWidth="1.5" /><circle cx="46" cy="24" r="3" fill="#f2b33d" />
            </svg>
            <svg className={`${s.pop} ${s.bob}`} style={{ ["--d" as string]: "1.2s" }} viewBox="0 0 80 60" aria-hidden="true">
              {[[24, 34], [44, 30], [60, 38], [38, 46]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="13" fill="#b9733a" stroke="#6b3b1f" strokeWidth="2" />)}
              <path d="M18 30c6-4 10 0 14-3M40 26c5-3 9 1 12-2" stroke="#f3d7a4" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </svg>
            <span className={`${s.pinned} ${s.pop}`} style={{ ["--d" as string]: "1.5s" }}>KIBO NO KI</span>
          </div>
          <p className={s.big}>Appreciate everything</p>
          <svg className={`${s.cup} ${s.pop} ${s.bob}`} style={{ ["--d" as string]: "1.4s" }} viewBox="0 0 40 56" aria-hidden="true">
            <path d="M6 14h28l-3 38H9z" fill="#c9a36b" stroke="#2b2a22" strokeWidth="2" />
            <rect x="4" y="8" width="32" height="8" rx="3" fill="#fff" stroke="#2b2a22" strokeWidth="2" />
            <rect x="9" y="26" width="22" height="14" rx="3" fill="#f6e6c4" />
          </svg>
          <Sakura style={{ right: "6%", top: "10%" }} />
          <Sakura style={{ right: "22%", top: "46%", width: "2.4rem" }} />
          <Sakura style={{ left: "46%", bottom: "30%", width: "2rem" }} />
        </div>
      </Reveal>
      <p className={s.note}>A preview of the page style we are growing into. Stickers you can place yourself are still being built; today you can type emoji into a page.</p>
    </section>
  );
}
