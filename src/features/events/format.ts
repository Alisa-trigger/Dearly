/** Dates and grouping for events. Calendar dates are YYYY-MM-DD and never shifted between zones. */
import { CATEGORY_LABELS, type Category } from "./schemas";

export type Occurrence = {
  event_id: string;
  on_date: string;
  starts_at: string | null;
  title: string;
  category: Category;
  repeat: string;
  date_basis: "explicit" | "inferred";
  location: string;
  description: string;
  timezone: string;
  space_id: string | null;
  space_name: string | null;
  created_by_username: string | null;
  source_count: number;
  reminder_count: number;
};

const DAY = 86_400_000;
const parse = (date: string) => Date.parse(`${date}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const shiftDate = (date: string, days: number) => iso(parse(date) + days * DAY);
export const daysBetween = (from: string, to: string) => Math.round((parse(to) - parse(from)) / DAY);

const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const formatDay = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`));
export const formatTime = (time: string | null) => (time ? time.slice(0, 5) : "All day");

/** "Today", "Tomorrow", "In 5 days" or "3 days ago". */
export function relativeDay(date: string, today: string): string {
  const n = daysBetween(today, date);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
}

/** Occurrences grouped by day, in order. Past days come newest first. */
export function groupByDay<T extends { on_date: string }>(items: T[], newestFirst = false): { date: string; items: T[] }[] {
  const days = new Map<string, T[]>();
  for (const item of items) days.set(item.on_date, [...(days.get(item.on_date) ?? []), item]);
  const ordered = [...days.entries()].sort(([a], [b]) => (newestFirst ? b.localeCompare(a) : a.localeCompare(b)));
  return ordered.map(([date, list]) => ({ date, items: list }));
}

/** The weeks of a month, Monday first. Days outside the month are null. */
export function monthGrid(month: string): { date: string | null }[][] {
  const first = `${month}-01`;
  const start = new Date(`${first}T00:00:00Z`);
  const length = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  const lead = (start.getUTCDay() + 6) % 7;
  const cells: { date: string | null }[] = [
    ...Array.from({ length: lead }, () => ({ date: null })),
    ...Array.from({ length }, (_, i) => ({ date: `${month}-${String(i + 1).padStart(2, "0")}` })),
  ];
  while (cells.length % 7) cells.push({ date: null });
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export const monthOf = (date: string) => date.slice(0, 7);
export function shiftMonth(month: string, by: number): string {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}
export const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
export const lastDayOf = (month: string) => shiftDate(`${shiftMonth(month, 1)}-01`, -1);

export const categoryLabel = (category: string) => CATEGORY_LABELS[category as Category] ?? "Other";

/** Birthdays and anniversaries are called out on the home page. */
export const isCelebration = (category: string) => category === "birthday" || category === "anniversary";

/** Where a reminder for an event should fall. */
export function reminderMoment(date: string, time: string | null, when: "same_day" | "day_before" | "week_before") {
  const offset = when === "same_day" ? 0 : when === "day_before" ? -1 : -7;
  return { date: shiftDate(date, offset), time: time ? time.slice(0, 5) : "09:00" };
}

/** Adds whole months, stopping at the end of a short month (31 January + 1 month = 28 February). */
function addMonthsClamped(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

/** The first day on or after `from` that an event falls on, or null for a one-off already past. */
export function nextOccurrence(start: string, repeat: string, from: string): string | null {
  if (start >= from) return start;
  if (repeat === "none") return null;
  if (repeat === "daily") return from;
  if (repeat === "weekly") return shiftDate(start, Math.ceil(daysBetween(start, from) / 7) * 7);
  const step = repeat === "yearly" ? 12 : 1;
  const [sy, sm] = start.split("-").map(Number);
  const [fy, fm] = from.split("-").map(Number);
  let n = Math.max(0, Math.floor(((fy - sy) * 12 + (fm - sm)) / step) * step);
  while (addMonthsClamped(start, n) < from) n += step;
  return addMonthsClamped(start, n);
}
