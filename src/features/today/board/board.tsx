"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { signOut } from "@/features/auth/actions";
import { saveEntry, type EntryState } from "@/features/diary/actions";
import { PROMPTS } from "../days";
import { Icon, Sticker, type ICONS, type StickerName } from "./art";
import s from "./board.module.css";

const NAV: { href: string; label: string; icon: keyof typeof ICONS }[] = [
  { href: "/dashboard", label: "Today", icon: "today" },
  { href: "/diary", label: "My Diary", icon: "diary" },
  { href: "/our-diary", label: "Us", icon: "us" },
  { href: "/events", label: "Plans", icon: "plans" },
  { href: "/companion", label: "Companion", icon: "companion" },
];

export type Day = { date: string; weekday: string; short: string; title: string; href: string; tag: string; sticker: StickerName; today: boolean };
export type Line = { key: string; text: string; href: string; meta: string };
export type BoardData = {
  name: string;
  range: string;
  todayDate: string;
  prompt: number;
  run: number;
  week: Day[];
  todays: Line[];
  events: Line[] | null;
  reminders: Line[] | null;
  spaces: Line[];
  letters: number;
  memories: Line[];
  drafts: Line[];
};

const INKS = ["#3b3350", "#e0527a", "#4a7fd4", "#e9a21d"];
type Stroke = { ink: string; points: string };

/** Lets a note be picked up and put somewhere else on the board. */
function useDrag(enabled: boolean) {
  const from = useRef<{ x: number; y: number } | null>(null);
  const [at, setAt] = useState({ x: 0, y: 0 });
  return {
    style: { translate: `${at.x}px ${at.y}px` },
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // Links, boxes and buttons inside a note keep their own clicks.
      if (!enabled || event.pointerType === "touch" || (event.target as Element).closest("a,button,input,textarea,label")) return;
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

function Note({ tone, tilt, title, move, children }: { tone: string; tilt: number; title: string; move: boolean; children: ReactNode }) {
  const drag = useDrag(move);
  return (
    <section className={`${s.note} ${s[tone]}`} aria-label={title} {...drag} style={{ ...drag.style, rotate: `${tilt}deg` }}>
      <i className={s.tape} aria-hidden="true" />
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Lines({ items, empty }: { items: Line[]; empty: string }) {
  if (!items.length) return <p>{empty}</p>;
  return (
    <ul className={s.lines}>
      {items.map((item) => (
        <li key={item.key}>
          <Link href={item.href}>{item.text}</Link>
          {item.meta && <small>{item.meta}</small>}
        </li>
      ))}
    </ul>
  );
}

/** Today's page, written straight onto a note. It is saved as a private diary entry. */
function Jot({ today, first }: { today: string; first: number }) {
  const [state, action, pending] = useActionState<EntryState, FormData>(saveEntry, {});
  const [index, setIndex] = useState(first);
  return (
    <form action={action} className={s.jot}>
      <input type="hidden" name="entry_date" value={today} />
      <input type="hidden" name="title" value="" />
      <input type="hidden" name="mood" value="" />
      <input type="hidden" name="tags" value="" />
      <textarea name="body_text" required maxLength={50000} aria-label="Write today's page" defaultValue={state.values?.body_text} placeholder={PROMPTS[index]} />
      <p role="alert">{state.error}</p>
      <span>
        <button type="button" onClick={() => setIndex((index + 1) % PROMPTS.length)}>Another prompt</button>
        <button className={s.keep} disabled={pending}>{pending ? "Keeping…" : "Keep this page"}</button>
      </span>
    </form>
  );
}

export function Board({ data, invitations, notifier }: { data: BoardData; invitations: ReactNode; notifier: ReactNode }) {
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
      <div className={`${s.glass} ${s.side}`}>
        <nav aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href} className={s.item} aria-current={item.label === "Today" ? "page" : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <i aria-hidden="true" />
        <details className={s.menu}>
          <summary aria-label="Options"><Icon name="dots" /></summary>
          <div className={s.drop}>
            <button type="button" onClick={() => setStrokes([])}>Clear my drawing</button>
            <Link href="/reminders">Reminders</Link>
            <Link href="/memory-lane">Memory Lane</Link>
            <Link href="/letters">Letters</Link>
            <Link href="/understanding">Understanding cards</Link>
            <Link href="/people">People</Link>
            <Link href="/try-ai">Try Dearly AI</Link>
          </div>
        </details>
        <details className={s.menu}>
          <summary aria-label="Profile"><span className={s.avatar}>{(data.name || "D").slice(0, 1).toUpperCase()}</span></summary>
          <div className={s.drop}>
            <strong>{data.name || "You"}</strong>
            <Link href="/account">Account</Link>
            <Link href="/companion/creator">My companion</Link>
            <form action={signOut}>
              <button>Sign out</button>
            </form>
          </div>
        </details>
      </div>

      <main className={s.board}>
        <div className={s.hero}>
          <h1>
            Welcome to your week{data.name && <>, <em>{data.name}</em></>}
          </h1>
          <p>{data.range} · {data.run === 1 ? "1 day in a row" : `${data.run} days in a row`}</p>
        </div>
        {invitations}

        <div className={s.spread}>
          <section className={s.week} aria-label="This week">
            <header>
              <h2>this week</h2>
              <Link href="/memory-lane">view all</Link>
            </header>
            <ol>
              {data.week.map((d) => (
                <li key={d.date} className={d.today ? s.now : undefined}>
                  <div>
                    <Link href={d.href} className={s.entry}>{d.title}</Link>
                    <p className={s.when}>{d.weekday} · {d.short}</p>
                  </div>
                  {d.tag ? <span className={s.pill}>{d.tag}</span> : <span />}
                  <span className={s.thumb}>{d.tag && <Sticker kind={d.sticker} />}</span>
                </li>
              ))}
            </ol>
          </section>

          <div className={s.notes}>
            <Note tone="yellow" tilt={-1.5} title="Today" move={!drawing}>
              {data.todays.length > 0 && <Lines items={data.todays} empty="" />}
              <Jot today={data.todayDate} first={data.prompt} />
            </Note>
            <Note tone="blue" tilt={1.5} title="Upcoming events" move={!drawing}>
              {data.events ? <Lines items={data.events} empty="No events in the next 30 days." /> : <p>Events are not set up yet.</p>}
              <Link href="/events" className={s.more}>All events and calendar</Link>
            </Note>
            <Note tone="pink" tilt={-1} title="Reminders" move={!drawing}>
              {data.reminders ? <Lines items={data.reminders} empty="No reminders in the next two weeks." /> : <p>Reminders are not set up yet.</p>}
              {notifier}
              <Link href="/reminders" className={s.more}>All reminders</Link>
            </Note>
            <Note tone="lilac" tilt={1} title="Together" move={!drawing}>
              {data.letters > 0 && (
                <p role="status">
                  You have {data.letters === 1 ? "a letter" : `${data.letters} letters`} waiting. <Link href="/letters">Open {data.letters === 1 ? "it" : "them"}</Link>
                </p>
              )}
              <Lines items={data.spaces} empty="No shared space yet." />
              <Link href="/people" className={s.more}>Create a space or invite someone</Link>
            </Note>
            <Note tone="mint" tilt={-1.5} title="Look back" move={!drawing}>
              <Lines items={data.memories} empty="Your earlier pages will come back to you here." />
              <Link href="/memory-lane" className={s.more}>Walk down Memory Lane</Link>
            </Note>
            <Note tone="peach" tilt={1} title="Not yet said" move={!drawing}>
              <Lines items={data.drafts} empty="Something you have not said can start here, privately." />
              <Link href="/letters/new" className={s.more}>Write a letter</Link>
              <Link href="/companion" className={s.more}>Ask about something you wrote</Link>
            </Note>
          </div>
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
