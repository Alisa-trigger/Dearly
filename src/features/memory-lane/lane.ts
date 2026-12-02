/** Puts a person's diary entries and events (including milestones) on one line of time. */
import type { Occurrence } from "@/features/events/format";

export type LaneEntry = { kind: "entry"; date: string; id: string; title: string | null; excerpt: string };
export type LaneEvent = { kind: "event"; date: string; occurrence: Occurrence };
export type LaneItem = LaneEntry | LaneEvent;
export type LaneMonth = { month: string; items: LaneItem[] };

const EXCERPT = 140;
export const excerptOf = (body: string) => {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > EXCERPT ? `${flat.slice(0, EXCERPT).trimEnd()}…` : flat;
};

/** Newest first within a year, as a diary reads: milestones before events before entries on a day. */
const rank = (item: LaneItem) => (item.kind === "event" ? (item.occurrence.category === "milestone" ? 0 : 1) : 2);

export function buildLane(entries: LaneEntry[], occurrences: Occurrence[]): LaneMonth[] {
  const items: LaneItem[] = [...entries, ...occurrences.map((occurrence): LaneEvent => ({ kind: "event", date: occurrence.on_date, occurrence }))];
  items.sort((a, b) => (a.date === b.date ? rank(a) - rank(b) : a.date < b.date ? 1 : -1));
  const months: LaneMonth[] = [];
  for (const item of items) {
    const month = item.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last?.month === month) last.items.push(item);
    else months.push({ month, items: [item] });
  }
  return months;
}

/** The first year to offer, from the oldest thing the person has. */
export function yearsToOffer(oldest: string | null, thisYear: number): number[] {
  const first = oldest ? Math.min(Number(oldest.slice(0, 4)), thisYear) : thisYear;
  return Array.from({ length: thisYear - first + 1 }, (_, i) => thisYear - i);
}
