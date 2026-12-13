import { Reveal } from "./reveal";
import s from "./mindmap.module.css";

type Line = { t: string; mark?: string };
type Branch = { id: string; head: string; tint: string; x: number; y: number; d: number; lines: Line[]; path: string };

/** Everything here exists in Dearly today. Drawing space is 1000 x 560. */
const BRANCHES: Branch[] = [
  { id: "people", head: "People", tint: "#d6dfe6", x: 30, y: 36, d: 0.5, path: "M386 262C334 226 294 152 262 126", lines: [{ t: "invite by username", mark: "#f7dc7a" }, { t: "one space per circle" }, { t: "you choose each time" }] },
  { id: "letters", head: "Letters", tint: "#e3d7e4", x: 396, y: 22, d: 0.7, path: "M500 234C500 200 500 170 500 140", lines: [{ t: "drafts stay unsent", mark: "#f4b6c4" }, { t: "sent: theirs to keep" }, { t: "one letter system" }] },
  { id: "plans", head: "Plans", tint: "#f6e6c4", x: 762, y: 36, d: 0.9, path: "M614 262C666 226 706 152 758 126", lines: [{ t: "birthdays, exams", mark: "#b9d79a" }, { t: "gentle reminders" }, { t: "beside the diary day" }] },
  { id: "shared", head: "Shared pages", tint: "#f2d3ce", x: 30, y: 412, d: 1.1, path: "M386 300C334 336 294 410 262 432", lines: [{ t: "written together", mark: "#f7dc7a" }, { t: "pause live any time" }, { t: "history is visible" }] },
  { id: "companion", head: "Companion", tint: "#dce5d5", x: 396, y: 426, d: 1.3, path: "M500 366C500 386 500 402 500 418", lines: [{ t: "says what it can read", mark: "#b9d79a" }, { t: "never reads photos" }, { t: "only what you share" }] },
  { id: "lane", head: "Memory Lane", tint: "#f1d9c6", x: 762, y: 412, d: 1.5, path: "M614 300C666 336 706 410 758 432", lines: [{ t: "year by year", mark: "#f4b6c4" }, { t: "newest first" }, { t: "private stays private" }] },
];

const w = (t: string) => Math.round(t.length * 7.1);

/** Small line sketches that sit in the corner of each branch. */
function Sketch({ id, x, y, d }: { id: string; x: number; y: number; d: number }) {
  const common = { className: `${s.ink} ${s.draw}`, pathLength: 1, style: { ["--d" as string]: `${d + 0.5}s` } };
  return (
    <g transform={`translate(${x} ${y})`}>
      {id === "people" && <><circle {...common} cx="10" cy="9" r="6" /><path {...common} d="M0 30c0-9 6-13 10-13s10 4 10 13" /><circle {...common} cx="30" cy="12" r="5" /><path {...common} d="M22 30c0-7 5-10 8-10s8 3 8 10" /></>}
      {id === "letters" && <><rect {...common} x="0" y="4" width="34" height="24" rx="2" /><path {...common} d="M0 6l17 14L34 6" /></>}
      {id === "plans" && <><rect {...common} x="0" y="4" width="32" height="26" rx="2" /><path {...common} d="M0 12h32M9 0v8M23 0v8M8 19h4M16 19h4M24 19h4M8 25h4" /></>}
      {id === "shared" && <><path {...common} d="M0 6h17v22H0zM17 6h17v22H17" /><path {...common} d="M4 12h9M4 17h9M21 12h9M21 17h9" /></>}
      {id === "companion" && <><circle {...common} cx="17" cy="17" r="13" /><circle cx="12" cy="15" r="1.6" fill="#2b2a22" /><circle cx="22" cy="15" r="1.6" fill="#2b2a22" /><path {...common} d="M12 22q5 4 10 0" /></>}
      {id === "lane" && <><path {...common} d="M0 28C8 8 20 4 34 6" /><circle cx="6" cy="22" r="2" fill="#2b2a22" /><circle cx="16" cy="12" r="2" fill="#2b2a22" /><circle cx="30" cy="7" r="2" fill="#2b2a22" /></>}
    </g>
  );
}

export function MindMap() {
  return (
    <section className={s.wrap} aria-labelledby="mind">
      <Reveal>
        <h2 id="mind">Everything <em>connects</em></h2>
        <p>Dearly is one small world, not a pile of apps. Each place links to the rest, and you decide what crosses over.</p>
      </Reveal>
      <Reveal className={s.board}>
        <svg className={s.map} viewBox="0 0 1000 560" role="img" aria-label="A map of Dearly: people, letters, plans, shared pages, the companion and Memory Lane all connect to your world.">
          <defs>
            <marker id="mm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1 1.5L8.5 5L1 8.5" fill="none" stroke="#2b2a22" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>

          {BRANCHES.map((b) => <path key={b.id} className={s.line} pathLength="1" style={{ ["--d" as string]: `${b.d}s` }} d={b.path} markerEnd="url(#mm-arrow)" />)}

          {/* The middle: corner brackets and a double underline, no box. */}
          <g className={s.fade} style={{ ["--d" as string]: "0.2s" }}>
            <text x="500" y="268" textAnchor="middle" className={s.cap}>dearly</text>
            <text x="500" y="304" textAnchor="middle" className={s.serif} fontSize="40" fontStyle="italic" letterSpacing="-1">Our world</text>
            <text x="500" y="344" textAnchor="middle" className={s.hand} fontSize="13">you choose what is shared</text>
          </g>
          <g className={s.ink} style={{ strokeWidth: 1.4 }}>
            <path className={s.draw} pathLength="1" d="M398 252v-8h10M602 252v-8h-10M398 352v8h10M602 352v8h-10" style={{ ["--d" as string]: "0.3s" }} />
            <path className={s.draw} pathLength="1" d="M410 314C450 318 550 318 590 314M416 320C460 323 540 323 584 320" style={{ ["--d" as string]: "0.6s", strokeWidth: 1 }} />
          </g>

          {BRANCHES.map((b) => {
            const head = w(b.head) + 24;
            return (
              <g key={b.id}>
                <g className={s.fade} style={{ ["--d" as string]: `${b.d}s` }}>
                  <rect x={b.x} y={b.y} width={head + 6} height="24" rx="3" fill={b.tint} className={s.tag} />
                  <text x={b.x + 10} y={b.y + 16} className={s.cap}>{b.head}</text>
                </g>
                {b.lines.map((line, i) => {
                  const ly = b.y + 50 + i * 22;
                  return (
                    <g key={line.t}>
                      {line.mark && <rect className={s.mark} x={b.x + 18} y={ly - 12} width={w(line.t) + 6} height="16" rx="2" fill={line.mark} opacity="0.75" style={{ ["--d" as string]: `${b.d + 0.5 + i * 0.1}s` }} />}
                      <g className={s.fade} style={{ ["--d" as string]: `${b.d + 0.3 + i * 0.12}s` }}>
                        <text x={b.x + 4} y={ly} className={s.hand}>›</text>
                        <text x={b.x + 20} y={ly} className={s.hand}>{line.t}</text>
                      </g>
                    </g>
                  );
                })}
                <Sketch id={b.id} x={b.x + (b.id === "letters" ? 176 : b.id === "companion" ? 176 : 160)} y={b.y - 2} d={b.d} />
              </g>
            );
          })}

          {/* Margin notes, in red and blue pen. */}
          <g className={s.fade} style={{ ["--d" as string]: "1.9s" }}>
            <text x="64" y="224" className={s.note} transform="rotate(-4 64 224)">private by default</text>
            <text x="730" y="224" className={s.note} transform="rotate(4 730 224)">you decide, each time</text>
            <text x="528" y="396" className={`${s.note} ${s.blue}`}>nothing crosses over</text>
            <text x="528" y="412" className={`${s.note} ${s.blue}`}>unless you say so</text>
          </g>
          {/* Legend */}
          <g className={s.fade} style={{ ["--d" as string]: "2.2s" }}>
            <rect x="30" y="316" width="64" height="18" rx="3" className={s.tag} fill="#fffdfa" />
            <text x="38" y="329" className={s.cap}>shared</text>
            <text x="102" y="330" className={s.hand} fontSize="12">on purpose</text>
          </g>
        </svg>
        <ul className={s.list}>
          {BRANCHES.map((b) => (
            <li key={b.id}><b style={{ background: b.tint }}>{b.head}</b><span>{b.lines.map((l) => l.t).join(" · ")}</span></li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
