import "server-only";
import { listOccurrences } from "@/features/events/data";
import { requireUser } from "@/lib/auth/require-user";
import { buildLane, excerptOf, yearsToOffer, type LaneEntry } from "./lane";

/** One year of the person's own entries plus every event they may see, personal and shared. */
export async function laneForYear(year: number, thisYear: number) {
  const { supabase, userId } = await requireUser();
  const from = `${year}-01-01`, to = `${year}-12-31`;
  const [entries, events, oldestEntry, oldestEvent] = await Promise.all([
    supabase.from("diary_entries").select("id, title, body_text, entry_date").eq("owner_id", userId)
      .gte("entry_date", from).lte("entry_date", to).order("entry_date", { ascending: false }).limit(400),
    listOccurrences(from, to),
    supabase.from("diary_entries").select("entry_date").eq("owner_id", userId).order("entry_date").limit(1),
    supabase.from("events").select("starts_on").order("starts_on").limit(1),
  ]);
  if (entries.error) throw new Error("Could not load your memories.");
  const rows: LaneEntry[] = entries.data.map((e) => ({ kind: "entry", date: e.entry_date as string, id: e.id as string, title: e.title as string | null, excerpt: excerptOf(e.body_text as string) }));
  const dates = [oldestEntry.data?.[0]?.entry_date, oldestEvent.data?.[0]?.starts_on].filter(Boolean) as string[];
  return { months: buildLane(rows, events.items), years: yearsToOffer(dates.sort()[0] ?? null, thisYear), eventsReady: events.ready };
}
