"use client";

import { useRouter } from "next/navigation";
import { useState, type MouseEvent, type ReactNode } from "react";

/** A link that lets the book finish moving (opening or closing) before the next page loads. */
export function MovingLink({ href, className, moving, label, children }: { href: string; className: string; moving: string; label?: string; children: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  function go(event: MouseEvent) {
    // New tabs and reduced motion keep the plain link behaviour.
    if (event.metaKey || event.ctrlKey || event.shiftKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    setBusy(true);
    event.currentTarget.closest("[data-book]")?.classList.add(moving);
    setTimeout(() => router.push(href), 520);
  }
  return (
    <a href={href} className={className} aria-label={label} aria-busy={busy} onClick={go}>
      {children}
    </a>
  );
}
