import { Reveal } from "./reveal";
import s from "./mindmap.module.css";

type Branch = { id: string; title: string; items: string[]; fill: string; x: number; y: number; d: string; path: string };

/** Everything here exists in Dearly today. Positions are in the 900 x 520 drawing space. */
const BRANCHES: Branch[] = [
  { id: "people", title: "People", items: ["invite by username", "you choose each time"], fill: "#d6dfe6", x: 40, y: 60, d: "0.5s", path: "M365 235C300 200 250 120 190 100" },
  { id: "letters", title: "Letters", items: ["drafts, unsent", "sent: theirs to keep"], fill: "#e3d7e4", x: 355, y: 20, d: "0.7s", path: "M450 205C450 150 450 110 450 90" },
  { id: "plans", title: "Plans", items: ["birthdays, exams", "gentle reminders"], fill: "#f6e6c4", x: 690, y: 60, d: "0.9s", path: "M535 235C600 200 650 120 700 100" },
  { id: "shared", title: "Shared pages", items: ["written together", "pause any time"], fill: "#f2d3ce", x: 40, y: 360, d: "1.1s", path: "M365 295C300 330 250 400 200 410" },
  { id: "companion", title: "Companion", items: ["tells you what it reads", "only what you share"], fill: "#dce5d5", x: 355, y: 400, d: "1.3s", path: "M450 325C450 370 450 390 450 400" },
  { id: "lane", title: "Memory Lane", items: ["year by year", "newest first"], fill: "#f1d9c6", x: 690, y: 360, d: "1.5s", path: "M535 295C600 330 650 400 700 410" },
];

export function MindMap() {
  return (
    <section className={s.wrap} aria-labelledby="mind">
      <Reveal>
        <h2 id="mind">Everything <em>connects</em></h2>
        <p>Dearly is one small world, not a pile of apps. Each place links to the rest, and you decide what crosses over.</p>
      </Reveal>
      <Reveal className={s.board}>
        <svg className={s.map} viewBox="0 0 900 520" role="img" aria-label="A map of Dearly: people, letters, plans, shared pages, the companion and Memory Lane all connect to your world.">
          {BRANCHES.map((b) => <path key={b.id} className={s.line} pathLength="1" style={{ ["--d" as string]: b.d }} d={b.path} />)}
          <path className={`${s.line} ${s.thin}`} pathLength="1" style={{ ["--d" as string]: "1.8s" }} d="M198 128C240 160 300 168 360 180M700 128C660 160 600 168 540 180" />
          <g className={`${s.node} ${s.sway}`} style={{ ["--d" as string]: "0.2s" }}>
            <rect x="360" y="215" width="180" height="90" rx="4" fill="#fffdfa" className={s.box} />
            <rect x="366" y="221" width="168" height="78" rx="2" fill="none" stroke="#2b2a22" strokeWidth="0.8" />
            <text x="450" y="268" textAnchor="middle" className={s.title}>Our world</text>
            <text x="450" y="290" textAnchor="middle" className={s.small}>you choose what is shared</text>
          </g>
          {BRANCHES.map((b) => (
            <g key={b.id} className={s.node} style={{ ["--d" as string]: b.d }}>
              <rect x={b.x} y={b.y} width="170" height="82" rx="3" fill={b.fill} className={`${s.box} ${b.id === "letters" || b.id === "lane" ? s.dash : ""}`} />
              <text x={b.x + 12} y={b.y + 28} className={s.label}>{b.title}</text>
              {b.items.map((item, i) => <text key={item} x={b.x + 12} y={b.y + 50 + i * 18} className={s.small}>· {item}</text>)}
            </g>
          ))}
          <g className={s.node} style={{ ["--d" as string]: "1.9s" }}>
            <text x="640" y="228" className={`${s.small} ${s.hot}`}>nothing crosses over</text>
            <text x="640" y="246" className={`${s.small} ${s.hot}`}>unless you say so</text>
          </g>
        </svg>
        <ul className={s.list}>
          {BRANCHES.map((b) => (
            <li key={b.id} style={{ background: b.fill }}><b>{b.title}</b><span>{b.items.join(" · ")}</span></li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
