"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const AREAS = [
  { label: "Home", href: "/dashboard" },
  { label: "My Diary", href: "/diary" },
  { label: "Our Diary", href: "/our-diary" },
  { label: "Reminders", href: "/reminders" },
  { label: "People", href: "/people", also: "/spaces" },
  { label: "Companion", href: "/companion" },
];

/** Areas without an address are not built yet, so they are not links. */
export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-5">
      {AREAS.map(({ label, href, also }) => {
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
              className={`border-b-2 pb-0.5 ${current ? "border-rose font-semibold text-plum-dark" : "border-transparent text-muted hover:text-plum"}`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
