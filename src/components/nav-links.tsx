"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Page = { label: string; href: string };
/** The five places. Every area of Dearly lives under one of them. */
const PLACES: { label: string; icon: string; pages: Page[]; also?: string[] }[] = [
  { label: "Today", icon: "☀", pages: [{ label: "Today", href: "/dashboard" }] },
  { label: "My Diary", icon: "📔", pages: [{ label: "Pages", href: "/diary" }, { label: "Letters", href: "/letters" }, { label: "Memory Lane", href: "/memory-lane" }] },
  { label: "Us", icon: "🤝", pages: [{ label: "Our Diary", href: "/our-diary" }, { label: "People", href: "/people" }, { label: "Understanding", href: "/understanding" }], also: ["/spaces"] },
  { label: "Plans", icon: "🗓", pages: [{ label: "Events", href: "/events" }, { label: "Reminders", href: "/reminders" }] },
  { label: "Companion", icon: "🐥", pages: [{ label: "Talk", href: "/companion" }, { label: "Look and personality", href: "/companion/creator" }, { label: "Try Dearly AI", href: "/try-ai" }] },
];

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function NavLinks() {
  const pathname = usePathname();
  const place = PLACES.find((p) => [...p.pages.map((page) => page.href), ...(p.also ?? [])].some((base) => under(pathname, base)));
  // The most specific match, so the creator does not also light up "Talk".
  const page = place?.pages.filter((p) => under(pathname, p.href)).sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <>
      <nav aria-label="Main" className="places">
        {PLACES.map((p) => (
          <Link key={p.label} href={p.pages[0].href} aria-current={p === place ? "page" : undefined}>
            <span className="places-icon" aria-hidden="true">{p.icon}</span>
            {p.label}
          </Link>
        ))}
      </nav>
      {place && place.pages.length > 1 && (
        <nav aria-label={place.label} className="rooms">
          {place.pages.map((p) => (
            <Link key={p.href} href={p.href} aria-current={p === page ? "page" : undefined}>{p.label}</Link>
          ))}
        </nav>
      )}
    </>
  );
}
