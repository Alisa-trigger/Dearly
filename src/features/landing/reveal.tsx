"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Eases its content into view the first time it is scrolled to. The stylesheet shows it at once when motion is reduced. */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); watch.disconnect(); } }, { threshold: 0.15 });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={className} data-seen={seen} style={{ transitionDelay: `${delay}ms` }} data-reveal>
      {children}
    </div>
  );
}
