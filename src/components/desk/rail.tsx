"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOut } from "@/features/auth/actions";
import { Icon, type ICONS } from "@/features/today/board/art";
import s from "./rail.module.css";

const NAV: { href: string; label: string; icon: keyof typeof ICONS; also?: string[] }[] = [
  { href: "/dashboard", label: "Today", icon: "today" },
  { href: "/diary", label: "My Diary", icon: "diary", also: ["/letters", "/memory-lane"] },
  { href: "/our-diary", label: "Us", icon: "us", also: ["/people", "/understanding", "/spaces"] },
  { href: "/events", label: "Plans", icon: "plans", also: ["/reminders"] },
  { href: "/companion", label: "Companion", icon: "companion", also: ["/try-ai"] },
];

/** One frosted bar down the side (along the bottom on a phone): places, options and profile. */
export function Rail({ name, children }: { name: string; children?: ReactNode }) {
  const path = usePathname();
  return (
    <div className={s.side}>
      <nav aria-label="Main">
        {NAV.map((item) => (
          <Link key={item.label} href={item.href} className={s.item} aria-current={[item.href, ...(item.also ?? [])].some((base) => path === base || path.startsWith(`${base}/`)) ? "page" : undefined}>
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      <i aria-hidden="true" />
      <details key={`options:${path}`} className={s.menu}>
        <summary aria-label="Options"><Icon name="dots" /></summary>
        <div className={s.drop}>
          {children}
          <Link href="/reminders">Reminders</Link>
          <Link href="/memory-lane">Memory Lane</Link>
          <Link href="/letters">Letters</Link>
          <Link href="/understanding">Understanding cards</Link>
          <Link href="/people">People</Link>
          <Link href="/try-ai">Try Dearly AI</Link>
        </div>
      </details>
      <details key={`profile:${path}`} className={s.menu}>
        <summary aria-label="Profile"><span className={s.avatar}>{(name || "D").slice(0, 1).toUpperCase()}</span></summary>
        <div className={s.drop}>
          <strong>{name || "You"}</strong>
          <Link href="/account">Account</Link>
          <Link href="/companion/creator">My companion</Link>
          <form action={signOut}>
            <button>Sign out</button>
          </form>
        </div>
      </details>
    </div>
  );
}
