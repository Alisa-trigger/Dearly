"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Due = { id: string; title: string; due_at: string };

const never = () => () => {};

/**
 * Shows a browser notification when a reminder falls due while Dearly is open.
 * Reminders themselves are stored and scheduled in the database; this only announces.
 */
export function ReminderNotifier({ items }: { items: Due[] }) {
  const supported = useSyncExternalStore(never, () => "Notification" in window, () => false);
  const initial = useSyncExternalStore(never, () => ("Notification" in window ? Notification.permission : "default"), () => "default");
  const [asked, setAsked] = useState<NotificationPermission | null>(null);
  const permission = asked ?? initial;

  useEffect(() => {
    if (!supported || permission !== "granted") return;
    const now = Date.now();
    // Timers longer than a day are left for a later visit.
    const timers = items
      .map((item) => ({ item, wait: Date.parse(item.due_at) - now }))
      .filter(({ wait }) => wait > 0 && wait < 86_400_000)
      .map(({ item, wait }) =>
        setTimeout(() => new Notification("Dearly reminder", { body: item.title, tag: `${item.id}:${item.due_at}` }), wait),
      );
    return () => timers.forEach(clearTimeout);
  }, [items, permission, supported]);

  if (!supported) return null;
  return (
    <p className="text-sm text-muted">
      {permission === "granted" ? (
        "Notifications are on while Dearly is open in this browser. Nothing is sent when it is closed."
      ) : permission === "denied" ? (
        "Your browser is blocking notifications. Due reminders are still listed here."
      ) : (
        <button className="link cursor-pointer" onClick={() => void Notification.requestPermission().then(setAsked)}>
          Notify me while Dearly is open
        </button>
      )}
    </p>
  );
}
