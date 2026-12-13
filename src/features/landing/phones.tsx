import s from "@/app/landing.module.css";

/** One iPhone with a Dynamic Island. The words are invented: nothing here is anyone's diary. */
export function Phones() {
  return (
    <div className={s.stageBox} aria-hidden="true">
      <i className={`${s.floater} ${s.f1}`}>Nani&apos;s kitchen</i>
      <i className={`${s.floater} ${s.f2}`}>a letter, not yet sent</i>
      <div className={s.cq}>
        <div className={s.titan}>
          <span className={`${s.btn1} ${s.bL}`} /><span className={`${s.btn2} ${s.bL}`} /><span className={`${s.btn2} ${s.bL} ${s.b3}`} /><span className={`${s.btn3} ${s.bR}`} />
          <div className={s.bezel}>
            <div className={s.display}>
              <div className={s.island}>
                <span className={s.lens} />
                <span className={s.islandBody}>
                  <svg viewBox="0 0 24 18"><rect x="1" y="2" width="22" height="14" rx="2.5" fill="#f2d3ce" /><path d="M1.5 3.5L12 11l10.5-7.5" fill="none" stroke="#2b2a22" strokeWidth="1.3" /></svg>
                  <b>A letter from Noor</b>
                  <em />
                </span>
              </div>

              <div className={s.status}>
                <span>9:41</span>
                <span className={s.icons}>
                  <svg viewBox="0 0 18 12"><path d="M1 9h2v2H1zM5 7h2v4H5zM9 4h2v7H9zM13 1h2v10h-2z" fill="currentColor" /></svg>
                  <svg viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor" /></svg>
                </span>
              </div>

              <div className={s.appBar}>
                <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <span><b>Our world</b><small>2 pages · today</small></span>
                <svg viewBox="0 0 24 24"><path d="M4 8h16M7 12h10M10 16h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              </div>

              <div className={s.tiles}>
                <div className={`${s.tileA} ${s.t1}`} style={{ background: "#f6e6c4" }}><small>My page</small><p>Nani&apos;s kitchen smelled of cardamom today.</p></div>
                <div className={`${s.tileA} ${s.t2}`} style={{ background: "#f2d3ce" }}>
                  <small>Noor&apos;s page</small>
                  <svg viewBox="0 0 60 40"><path d="M30 34C8 20 12 6 24 8c4 1 6 4 6 6 0-2 2-5 6-6 12-2 16 12-6 26z" fill="none" stroke="#c24a63" strokeWidth="2" strokeLinejoin="round" /><path d="M4 30L56 8" stroke="#2b2a22" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </div>
                <div className={`${s.live} ${s.t3}`}><span className={s.dots}><i /><i /><i /></span><b>Noor is writing now</b></div>
                <div className={`${s.tileA} ${s.t4}`} style={{ background: "#d6dfe6" }}><small>Plans</small><p>Noor&apos;s birthday, Friday.</p></div>
                <div className={`${s.tileA} ${s.t5}`} style={{ background: "#dce5d5" }}><small>Look back</small><p>One year ago: the long way home.</p></div>
              </div>

              <div className={s.dock}>
                <span className={s.field}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>Write a page...</span>
                <span className={s.round}>+</span>
              </div>
              <span className={s.home} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
