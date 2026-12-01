/** Grouping and wording for reminders. No database or browser access. */
export type Grouped<T> = { overdue: T[]; upcoming: T[]; done: T[] };

export function groupReminders<T extends { status: string; due_at: string }>(items: T[], now: Date): Grouped<T> {
  const sorted = [...items].sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at));
  const active = sorted.filter((item) => item.status === "active");
  return {
    overdue: active.filter((item) => Date.parse(item.due_at) < now.getTime()),
    upcoming: active.filter((item) => Date.parse(item.due_at) >= now.getTime()),
    done: sorted.filter((item) => item.status === "done").reverse(),
  };
}

/** The date and time as written in the reminder's own time zone. */
export function formatDue(dueAt: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone,
  }).format(new Date(dueAt));
}

/** "2030-01-31T09:00:00" from the database, split for the form fields. */
export const splitLocal = (local: string) => ({ date: local.slice(0, 10), time: local.slice(11, 16) });
