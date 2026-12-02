/**
 * What an agent may read about reminders and events, through the asker's own client,
 * so Row Level Security applies. The Personal Agent reads personal items only; the
 * Shared Agent reads one space's only.
 *
 * A saved item stays after a page leaves memories (people still see it), but the Shared
 * Agent reads it only while EVERY page it came from is consented. Otherwise words taken
 * from a withdrawn page would still reach the AI.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { nextOccurrence } from "@/features/events/format";
import { formatDue } from "@/features/reminders/format";
import type { EventItem, Planner, ReminderItem } from "./planner-tools";

type Scope = { userId: string } | { spaceId: string };
type Pages = { page_id: string }[];
type ReminderRow = { title: string; due_at: string; timezone: string; repeat: string; status: string; reminder_sources: Pages };
type EventRow = { title: string; starts_on: string; starts_at: string | null; category: string; repeat: string; location: string; date_basis: string; event_sources: Pages };

export function plannerReader(client: SupabaseClient, scope: Scope): Planner {
  /** Pages whose words may reach the Shared Agent right now. */
  async function consented(spaceId: string) {
    const { data, error } = await client.rpc("list_shared_memories", { p_space: spaceId });
    if (error) throw new Error("planner_unavailable");
    return new Set((data as { page_id: string }[]).map((row) => row.page_id));
  }
  async function allowed<T>(rows: T[], pagesOf: (row: T) => Pages): Promise<T[]> {
    if (!("spaceId" in scope) || !rows.some((row) => pagesOf(row).length)) return rows;
    const ok = await consented(scope.spaceId);
    return rows.filter((row) => pagesOf(row).every((page) => ok.has(page.page_id)));
  }
  // Narrows a query to the person's own rows, or to the one space.
  type Filterable = { eq(column: string, value: string): unknown };
  const owned = <Q,>(query: Q): Q => {
    const filterable = query as unknown as Filterable;
    return ("userId" in scope ? filterable.eq("owner_id", scope.userId) : filterable.eq("space_id", scope.spaceId)) as Q;
  };

  return {
    async reminders(): Promise<ReminderItem[]> {
      const { data, error } = await owned(client.from("reminders").select("title, due_at, timezone, repeat, status, reminder_sources(page_id)"))
        .order("due_at")
        .limit(50);
      if (error) throw new Error("planner_unavailable");
      // Only these fields leave: no ids, notes or sources.
      return (await allowed(data as unknown as ReminderRow[], (r) => r.reminder_sources)).map((row) => ({
        title: row.title,
        when: `${formatDue(row.due_at, row.timezone)} (${row.timezone})`,
        repeat: row.repeat,
        status: row.status,
      }));
    },
    async events(today: string): Promise<EventItem[]> {
      const { data, error } = await owned(client.from("events").select("title, starts_on, starts_at, category, repeat, location, date_basis, event_sources(page_id)"))
        .order("starts_on")
        .limit(100);
      if (error) throw new Error("planner_unavailable");
      return (await allowed(data as unknown as EventRow[], (r) => r.event_sources))
        .map((row) => ({
          title: row.title, next: nextOccurrence(row.starts_on, row.repeat, today), time: row.starts_at?.slice(0, 5) ?? null,
          category: row.category, repeat: row.repeat, location: row.location, date_basis: row.date_basis,
        }))
        .sort((a, b) => (a.next ?? "9999").localeCompare(b.next ?? "9999"));
    },
  };
}
