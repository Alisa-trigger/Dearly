"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import { Doodle, Icon, Picture, Sticker, type ICONS } from "./art";
import s from "./board.module.css";

const NAV: { href: string; label: string; icon: keyof typeof ICONS }[] = [
  { href: "/home-preview", label: "Today", icon: "today" },
  { href: "/diary", label: "My Diary", icon: "diary" },
  { href: "/our-diary", label: "Us", icon: "us" },
  { href: "/events", label: "Plans", icon: "plans" },
  { href: "/companion", label: "Companion", icon: "companion" },
];

// Made-up week, for the design only.
const WEEK = [
  { day: "Mon", date: 30, tone: "pink", lines: ["slow start", "called Ammi"], sticker: "flower" },
  { day: "Tue", date: 1, tone: "blue", lines: ["first tea outside"], picture: "tea" },
  { day: "Wed", date: 2, tone: "yellow", lines: ["cardamom bread", "it actually rose!"], sticker: "cherry" },
  { day: "Thu", date: 3, tone: "lilac", lines: ["write to Noor", "evening walk"], sticker: "cat", today: true },
  { day: "Fri", date: 4, tone: "mint", lines: ["dinner at 8"], picture: "window" },
  { day: "Sat", date: 5, tone: "peach", lines: ["market steps", "buy film"], sticker: "sun" },
  { day: "Sun", date: 6, tone: "pink", lines: ["rest. really."], picture: "hills" },
] as const;

const INKS = ["#3b3350", "#e0527a", "#4a7fd4", "#e9a21d"];
type Stroke = { ink: string; points: string };

/** Lets a note be picked up and put somewhere else on the board. */
function useDrag(enabled: boolean) {
  const from = useRef<{ x: number; y: number } | null>(null);
  const [at, setAt] = useState({ x: 0, y: 0 });
  return {
    style: { translate: `${at.x}px ${at.y}px` },
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!enabled || event.pointerType === "touch") return;
      from.current = { x: event.clientX - at.x, y: event.clientY - at.y };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (from.current) setAt({ x: event.clientX - from.current.x, y: event.clientY - from.current.y });
    },
    onPointerUp() {
      from.current = null;
    },
  };
}

function Note({ tone, tilt, title, move, children }: { tone: string; tilt: number; title: string; move: boolean; children: React.ReactNode }) {
  const drag = useDrag(move);
  return (
    <section className={`${s.note} ${s[tone]}`} {...drag} style={{ ...drag.style, rotate: `${tilt}deg` }}>
      <i className={s.tape} aria-hidden="true" />
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** On a phone the week is swiped, so it opens on today. */
function showToday(day: HTMLLIElement | null) {
  const week = day?.parentElement;
  if (week && week.scrollWidth > week.clientWidth) week.scrollLeft = day.offsetLeft - week.offsetLeft - (week.clientWidth - day.offsetWidth) / 2;
}

export function Board() {
  const [drawing, setDrawing] = useState(false);
  const [ink, setInk] = useState(INKS[1]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const active = useRef(false);

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return `${Math.round(event.clientX - box.left)},${Math.round(event.clientY - box.top)}`;
  };
  function start(event: PointerEvent<SVGSVGElement>) {
    if (!drawing) return;
    active.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const first = point(event);
    setStrokes((all) => [...all, { ink, points: `${first} ${first}` }]);
  }
  function extend(event: PointerEvent<SVGSVGElement>) {
    if (!active.current) return;
    const next = point(event);
    setStrokes((all) => [...all.slice(0, -1), { ...all[all.length - 1], points: `${all[all.length - 1].points} ${next}` }]);
  }

  return (
    <div className={s.page}>
      <header className={`${s.glass} ${s.top}`}>
        <Link href="/home-preview" className={s.brand}>Dearly</Link>
        <span className={s.crumb}>Week 49 · 30 Nov to 6 Dec</span>
        <span className={s.spacer} />
        <span className={s.sample}>Sample data</span>
        <details className={s.menu}>
          <summary aria-label="Options"><Icon name="dots" /></summary>
          <div className={s.drop}>
            <button type="button" onClick={() => setStrokes([])}>Clear my drawing</button>
            <Link href="/reminders">Reminders</Link>
            <Link href="/memory-lane">Memory Lane</Link>
          </div>
        </details>
        <details className={s.menu}>
          <summary aria-label="Profile"><span className={s.avatar}>M</span></summary>
          <div className={s.drop}>
            <strong>Mira</strong>
            <Link href="/account">Account</Link>
            <Link href="/companion/creator">My companion</Link>
          </div>
        </details>
      </header>

      <nav className={`${s.glass} ${s.side}`} aria-label="Main">
        {NAV.map((item) => (
          <Link key={item.label} href={item.href} aria-current={item.label === "Today" ? "page" : undefined}>
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <main className={s.board}>
        <div className={s.hero}>
          <p className={s.aside}>
            a fresh page for you
            <Doodle kind="loop" className={s.loop} />
          </p>
          <h1>
            Welcome to your week, <em>Mira</em>
            <Doodle kind="underline" className={s.underline} />
          </h1>
          <p className={`${s.aside} ${s.right}`}>
            <Doodle kind="spark" className={s.spark} />
            4 days kept
          </p>
        </div>

        <ol className={s.week} aria-label="This week">
          {WEEK.map((d) => (
            <li key={d.day} className={"today" in d ? s.now : undefined} ref={"today" in d ? showToday : undefined}>
              <p className={s.dayHead}>
                <span>{d.day}</span>
                <b className={s[d.tone]}>{d.date}</b>
              </p>
              <ul>
                {d.lines.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
              {"picture" in d && (
                <span className={s.photo}>
                  <Picture of={d.picture} />
                </span>
              )}
              {"sticker" in d && (
                <span className={s.sticker}>
                  <Sticker kind={d.sticker} />
                </span>
              )}
            </li>
          ))}
        </ol>

        <div className={s.notes}>
          <Note tone="yellow" tilt={-2} title="This week I want to" move={!drawing}>
            <p>Be gentle with mornings, and finish the letter I keep starting.</p>
          </Note>
          <Note tone="pink" tilt={1.5} title="Little list" move={!drawing}>
            {["Water the plants", "Print our photos", "Book the train"].map((item, i) => (
              <label key={item} className={s.check}>
                <input type="checkbox" defaultChecked={i === 0} />
                <span>{item}</span>
              </label>
            ))}
          </Note>
          <Note tone="lilac" tilt={-1} title="From Noor" move={!drawing}>
            <p>“Save me the corner piece. I am coming on Friday.”</p>
            <small>shared with you · 2 December 2026</small>
          </Note>
          <Note tone="blue" tilt={2} title="Coming up" move={!drawing}>
            <p>Ammi&rsquo;s birthday</p>
            <small>Saturday, 5 December 2026</small>
            <Doodle kind="circle" className={s.circle} />
          </Note>
          <Note tone="mint" tilt={-1.5} title="A year ago" move={!drawing}>
            <p>You flew a red kite and lost it to the neem tree.</p>
            <small><time dateTime="2025-12-03">Wednesday, 3 December 2025</time></small>
            <Doodle kind="swirl" className={s.swirl} />
          </Note>
        </div>

        <svg
          className={`${s.ink} ${drawing ? s.inking : ""}`}
          onPointerDown={start}
          onPointerMove={extend}
          onPointerUp={() => (active.current = false)}
          onPointerCancel={() => (active.current = false)}
          aria-label="Drawing layer"
        >
          {strokes.map((stroke, i) => (
            <polyline key={i} points={stroke.points} stroke={stroke.ink} />
          ))}
        </svg>
      </main>

      <div className={`${s.glass} ${s.tools}`} role="toolbar" aria-label="Drawing tools">
        <button type="button" aria-pressed={!drawing} aria-label="Move notes" onClick={() => setDrawing(false)}><Icon name="pointer" /></button>
        <button type="button" aria-pressed={drawing} aria-label="Draw" onClick={() => setDrawing(true)}><Icon name="pen" /></button>
        <i aria-hidden="true" />
        {INKS.map((colour, i) => (
          <button key={colour} type="button" className={s.swatch} aria-label={["Plum ink", "Rose ink", "Blue ink", "Amber ink"][i]} aria-pressed={ink === colour}
            onClick={() => { setInk(colour); setDrawing(true); }}>
            <span style={{ background: colour }} />
          </button>
        ))}
        <i aria-hidden="true" />
        <button type="button" aria-label="Undo" disabled={!strokes.length} onClick={() => setStrokes((all) => all.slice(0, -1))}><Icon name="undo" /></button>
        <button type="button" aria-label="Clear drawing" disabled={!strokes.length} onClick={() => setStrokes([])}><Icon name="trash" /></button>
      </div>
    </div>
  );
}
