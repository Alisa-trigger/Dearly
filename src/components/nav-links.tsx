"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const AREAS = [
  { label: "Home", href: "/dashboard" },
  { label: "My Diary", href: "/diary" },
  { label: "Our Diary", href: "/our-diary" },
  { label: "Memory Lane", href: "/memory-lane" },
  { label: "Understanding", href: "/understanding" },
  { label: "Letters", href: "/letters" },
  { label: "Events", href: "/events" },
  { label: "Reminders", href: "/reminders" },
  { label: "People", href: "/people", also: "/spaces" },
  { label: "Companion", href: "/companion" },
  { label: "✦ Try Dearly AI", href: "/try-ai", highlight: true },
];

/** Areas without an address are not built yet, so they are not links. */
export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-5">
      {AREAS.map(({ label, href, also, highlight }) => {
        if (!href) {
          return (
            <li key={label} className="text-muted">
              {label} <span className="tag">soon</span>
            </li>
          );
        }
        const current = pathname.startsWith(href) || (also ? pathname.startsWith(also) : false);
        return (
          <li key={label}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={`inline-block border-2 border-edge px-2.5 py-1 text-sm font-bold ${current ? "bg-plum text-white shadow-[3px_3px_0_var(--color-edge)]" : highlight ? "bg-blush text-edge shadow-[3px_3px_0_var(--color-edge)] hover:bg-paper" : "bg-paper text-edge hover:bg-blush"}`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
