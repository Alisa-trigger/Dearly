import s from "@/app/landing.module.css";

/** Three phones showing what Dearly feels like. The words are invented: nothing here is anyone's diary. */
export function Phones() {
  return (
    <div className={s.phones} aria-hidden="true">
      <div className={`${s.phone} ${s.p1}`}>
        <div className={s.screen} style={{ background: "#f6e6c4" }}>
          <small>Today</small>
          <b>Welcome to your week</b>
          <i style={{ background: "#f2d3ce" }}>Who did you think of today, and why?</i>
          <i style={{ background: "#d6dfe6" }}>No events in the next 30 days.</i>
          <i style={{ background: "#dce5d5" }}>Your earlier pages come back here.</i>
        </div>
      </div>
      <div className={`${s.phone} ${s.p2}`}>
        <div className={s.screen} style={{ background: "#fbf6ea" }}>
          <small>Our Diary</small>
          <b className={s.big}>Our world</b>
          <i style={{ background: "#f2d3ce" }}>Nani&apos;s kitchen</i>
          <i style={{ background: "#e3d7e4" }}>The long way home</i>
          <i style={{ background: "#f6e6c4" }}>Two pages, side by side</i>
        </div>
      </div>
      <div className={`${s.phone} ${s.p3}`}>
        <div className={s.screen} style={{ background: "#dce5d5" }}>
          <small>A letter</small>
          <b>You have a letter waiting.</b>
          <span className={s.seal} />
          <i style={{ background: "#fffdfa" }}>Dear you, I never said thank you for the bread.</i>
        </div>
      </div>
    </div>
  );
}
