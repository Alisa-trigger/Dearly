import type { ReactNode } from "react";
import s from "@/app/landing.module.css";

function Status() {
  return (
    <div className={s.status}>
      <span>9:41</span>
      <span className={s.icons}>
        <svg viewBox="0 0 18 12"><path d="M1 9h2v2H1zM5 7h2v4H5zM9 4h2v7H9zM13 1h2v10h-2z" fill="currentColor" /></svg>
        <svg viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor" /></svg>
      </span>
    </div>
  );
}

/** An iPhone with a Dynamic Island. Only the front phone plays the island animation. */
function Device({ className, live, children }: { className: string; live?: boolean; children: ReactNode }) {
  return (
    <div className={`${s.dev} ${className}`}>
      <div className={s.titan}>
        <span className={`${s.btn1} ${s.bL}`} /><span className={`${s.btn2} ${s.bL}`} /><span className={`${s.btn2} ${s.bL} ${s.b3}`} /><span className={`${s.btn3} ${s.bR}`} />
        <div className={s.bezel}>
          <div className={s.display}>
            <div className={`${s.island} ${live ? s.liveIsland : ""}`}>
              <span className={s.lens} />
              {live && (
                <span className={s.islandBody}>
                  <svg viewBox="0 0 24 18"><rect x="1" y="2" width="22" height="14" rx="2.5" fill="#f2d3ce" /><path d="M1.5 3.5L12 11l10.5-7.5" fill="none" stroke="#2b2a22" strokeWidth="1.3" /></svg>
                  <b>A letter from Noor</b>
                  <em />
                </span>
              )}
            </div>
            <Status />
            {children}
            <span className={s.home} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Three phones showing what Dearly feels like. The words are invented: nothing here is anyone's diary. */
export function Phones() {
  return (
    <div className={s.trio} aria-hidden="true">
      <Device className={s.d1}>
        <div className={s.scr}>
          <small>Today · 7 to 13 Dec</small>
          <h4>Welcome to your week</h4>
          <i style={{ background: "#f2d3ce" }}>Who did you think of today, and why?</i>
          <i style={{ background: "#d6dfe6" }}>No events in the next 30 days.</i>
          <i style={{ background: "#dce5d5" }}>Your earlier pages come back here.</i>
          <i style={{ background: "#e3d7e4" }}>Together: a letter is waiting.</i>
          <i style={{ background: "#f1d9c6" }}>Something you have not said can start here.</i>
          <i style={{ background: "#f6e6c4" }}>Plans: Noor&apos;s birthday, Friday.</i>
          <i style={{ background: "#d6dfe6" }}>Your companion tells you what it can read.</i>
        </div>
      </Device>

      <Device className={s.d2} live>
        <div className={s.scr}>
          <small>Our diary · 2 pages</small>
          <h4 className={s.big}>Our world</h4>
          <div className={s.pgs}>
            <div className={s.pg}><b>Mine</b><p>Nani&apos;s kitchen smelled of cardamom again.</p></div>
            <div className={s.pg}><b>Noor</b><p>The long way home, past the blue door.</p></div>
          </div>
          <div className={s.writing}><span className={s.dots}><i /><i /><i /></span>Noor is writing now</div>
          <i style={{ background: "#f6e6c4" }}>Her page appears as she writes. Pause any time.</i>
          <i style={{ background: "#d6dfe6" }}>Plans: Noor&apos;s birthday, Friday.</i>
          <i style={{ background: "#dce5d5" }}>One year ago: the long way home.</i>
          <i style={{ background: "#f2d3ce" }}>Shared on purpose. Nothing else crosses over.</i>
        </div>
        <div className={s.dock}>
          <span className={s.field}>Write a page...</span>
          <span className={s.round}>+</span>
        </div>
      </Device>

      <Device className={s.d3}>
        <div className={`${s.scr} ${s.letter}`}>
          <small>Letters</small>
          <h4>You have a letter waiting.</h4>
          <span className={s.seal} />
          <div className={s.paper}><p>Dear you, I never said thank you for the bread. I kept the recipe. I kept the crumbs too.</p><em>Noor</em></div>
          <span className={s.open}>Open it</span>
        </div>
      </Device>
    </div>
  );
}
