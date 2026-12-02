"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Creature } from "./creature";
import type { Expression } from "./parts";
import type { Companion } from "./schema";
import { freshPace, mayTalk, react, soonWhat, spoke, type Moment, type Pace } from "./voice";

const IDLE_REST_MS = 90_000;
const IDLE_SLEEP_MS = 240_000;
const QUIET_KEY = "dearly:companion-quiet";
const PACE_KEY = "dearly:companion-pace";

/** Which moment a page is, from its address alone. Nothing on the page is read. */
function momentFor(pathname: string, search: string): Moment | null {
  if (pathname.startsWith("/companion/creator")) return null;
  if (pathname === "/diary/new" || /^\/diary\/[^/]+\/edit$/.test(pathname)) return "writing";
  if (/^\/diary\/[^/]+$/.test(pathname)) return new URLSearchParams(search).get("saved") ? "saved" : null;
  if (pathname.startsWith("/memory-lane")) return "lane";
  if (pathname.startsWith("/our-diary") || pathname.startsWith("/spaces")) return "shared";
  if (pathname === "/dashboard") return "welcome";
  return null;
}
const isShared = (pathname: string) => pathname.startsWith("/our-diary") || pathname.startsWith("/spaces");

const read = <T,>(key: string, fallback: T): T => {
  try { const v = sessionStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};

/**
 * The companion that lives in the corner. It knows only which kind of page you are on and how
 * many personal events are near; it holds no diary text and calls no AI. It speaks rarely,
 * rests when you are away, and can be silenced.
 */
export function CompanionDock({ companion, soon }: { companion: Companion; soon: { today: number; tomorrow: number } }) {
  const pathname = usePathname();
  const [expression, setExpression] = useState<Expression>("neutral");
  const [line, setLine] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const pace = useRef<Pace>(freshPace());
  const lastLine = useRef<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const traits = companion.config.traits;

  // Say something for this kind of page, if it is time, then settle.
  useEffect(() => {
    const timer = setTimeout(() => {
      let isQuiet = false;
      try { isQuiet = localStorage.getItem(QUIET_KEY) === "1"; } catch {}
      setQuiet(isQuiet);
      pace.current = read<Pace>(PACE_KEY, pace.current);
      if (isQuiet) { setExpression("sleepy"); return; }
      const moment = momentFor(pathname, window.location.search);
      if (!moment) { setExpression("neutral"); return; }
      const now = Date.now();
      let chosen: Moment = moment;
      const what = soonWhat(isShared(pathname) ? 0 : soon.today, isShared(pathname) ? 0 : soon.tomorrow);
      // Greet once; on later visits to the home page, mention what is near instead.
      if (moment === "welcome" && what && pace.current.said > 0) chosen = "soon";
      if (!mayTalk(pace.current, chosen, now)) { setExpression(react(chosen, traits, 0.99).expression); return; }
      const result = react(chosen, traits, Math.random(), { last: lastLine.current, what: chosen === "soon" ? (what ?? undefined) : undefined });
      setExpression(result.expression);
      if (!result.line || (chosen === "soon" && !what)) return;
      lastLine.current = result.line;
      pace.current = spoke(pace.current, chosen, now);
      try { sessionStorage.setItem(PACE_KEY, JSON.stringify(pace.current)); } catch {}
      setLine(result.line);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setLine(null), 8000);
    }, 900);
    return () => clearTimeout(timer);
  }, [pathname, traits, soon.today, soon.tomorrow]);

  // Rest when you have been away a while, wake the moment you are back.
  useEffect(() => {
    let rest: ReturnType<typeof setTimeout>, sleep: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(rest); clearTimeout(sleep);
      rest = setTimeout(() => setExpression("sleepy"), IDLE_REST_MS);
      sleep = setTimeout(() => setLine(null), IDLE_SLEEP_MS);
    };
    const wake = () => { setExpression((e) => (e === "sleepy" && !localStorageQuiet() ? "neutral" : e)); arm(); };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    arm();
    return () => { clearTimeout(rest); clearTimeout(sleep); events.forEach((e) => window.removeEventListener(e, wake)); };
  }, []);

  function toggleQuiet() {
    const next = !quiet;
    setQuiet(next);
    try { localStorage.setItem(QUIET_KEY, next ? "1" : "0"); } catch {}
    setExpression(next ? "sleepy" : "neutral");
    setLine(null);
    setOpen(false);
  }

  if (pathname.startsWith("/companion/creator")) return null;
  const writing = momentFor(pathname, "") === "writing";
  return (
    <div className="companion-dock">
      {line && !quiet && <p role="status" className="companion-bubble">{line}</p>}
      {open && (
        <div className="companion-menu" role="menu">
          <p className="text-sm font-bold">{companion.name}</p>
          <Link href="/companion/creator" className="link text-sm" role="menuitem">Change its look or personality</Link>
          <button type="button" className="link text-left text-sm" role="menuitem" onClick={toggleQuiet}>{quiet ? "Let it speak again" : "Quiet mode"}</button>
        </div>
      )}
      <button type="button" className="companion-body" aria-expanded={open} aria-label={`${companion.name}, your companion. Open its menu.`} onClick={() => setOpen((v) => !v)}>
        <Creature config={companion.config} species={companion.species} expression={expression} animated={!quiet} size={writing ? 104 : 84} label="" />
      </button>
    </div>
  );
}

function localStorageQuiet() {
  try { return localStorage.getItem(QUIET_KEY) === "1"; } catch { return false; }
}
