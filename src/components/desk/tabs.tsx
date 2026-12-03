"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Page = { label: string; href: string };
/** The five places. Every area of Dearly lives under one of them. */
const PLACES: { label: string; pages: Page[]; also?: string[] }[] = [
  { label: "Today", pages: [{ label: "Today", href: "/dashboard" }] },
  { label: "My Diary", pages: [{ label: "Pages", href: "/diary" }, { label: "Letters", href: "/letters" }, { label: "Memory Lane", href: "/memory-lane" }] },
  { label: "Us", pages: [{ label: "Our Diary", href: "/our-diary" }, { label: "People", href: "/people" }, { label: "Understanding", href: "/understanding" }], also: ["/spaces"] },
  { label: "Plans", pages: [{ label: "Events", href: "/events" }, { label: "Reminders", href: "/reminders" }] },
  { label: "Companion", pages: [{ label: "Talk", href: "/companion" }, { label: "Look and personality", href: "/companion/creator" }, { label: "Try Dearly AI", href: "/try-ai" }] },
];

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function Tabs() {
  const pathname = usePathname();
  const place = PLACES.find((p) => [...p.pages.map((page) => page.href), ...(p.also ?? [])].some((base) => under(pathname, base)));
  if (!place || place.pages.length < 2) return null;
  // The most specific match, so the creator does not also light up "Talk".
  const page = place.pages.filter((p) => under(pathname, p.href)).sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <nav className="desk-tabs" aria-label={place.label}>
      {place.pages.map((p) => (
        <Link key={p.href} href={p.href} aria-current={p === page ? "page" : undefined}>{p.label}</Link>
      ))}
    </nav>
  );
}
