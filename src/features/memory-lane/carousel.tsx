"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, type ReactNode } from "react";

/** Pages standing in a curve: the middle one faces you, its neighbours turn away. */
export function Carousel({ children, count }: { children: ReactNode; count: number }) {
  const track = useRef<HTMLOListElement>(null);

  const curve = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    for (const card of Array.from(el.children) as HTMLElement[]) {
      const off = Math.max(-1.6, Math.min(1.6, (card.offsetLeft + card.offsetWidth / 2 - middle) / card.offsetWidth));
      card.style.setProperty("--off", off.toFixed(3));
      card.style.setProperty("--far", Math.abs(off).toFixed(3));
      card.style.zIndex = String(100 - Math.round(Math.abs(off) * 10));
    }
  }, []);

  useEffect(() => {
    curve();
    addEventListener("resize", curve);
    return () => removeEventListener("resize", curve);
  }, [curve, count]);

  const move = (step: number) => {
    const card = track.current?.firstElementChild as HTMLElement | null;
    if (card) track.current!.scrollBy({ left: step * card.offsetWidth, behavior: "smooth" });
  };

  return (
    <>
      <ol ref={track} className="curve" onScroll={curve} tabIndex={0} aria-label="Memories, newest first">
        {children}
      </ol>
      <div className="rounds">
        <button type="button" className="round" onClick={() => move(-1)} aria-label="Newer memory">‹</button>
        <Link href="/diary/new" className="round" aria-label="Write an entry" title="Write an entry">+</Link>
        <button type="button" className="round" onClick={() => move(1)} aria-label="Older memory">›</button>
      </div>
    </>
  );
}
