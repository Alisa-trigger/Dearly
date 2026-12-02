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
import type { CardItem, EventItem, Planner, ReminderItem } from "./planner-tools";

type Scope = { userId: string } | { spaceId: string };
type Pages = { page_id: string }[];
type ReminderRow = { title: string; due_at: string; timezone: string; repeat: string; status: string; reminder_sources: Pages };
type EventRow = { title: string; starts_on: string; starts_at: string | null; category: string; repeat: string; location: string; date_basis: string; event_sources: Pages };

type SharedRow = { card_id: string; owner_username: string; kind: string; prompt: string; answer: string; via_space?: string | null };

/**
 * `sharedWithMe`: whether the Personal Agent may also read cards other people shared with
 * the asker. It stays off in free-tier test mode, where those people's words must not be sent.
 */
export function plannerReader(client: SupabaseClient, scope: Scope, options: { sharedWithMe?: boolean } = {}): Planner {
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
    // A person's own cards, plus (if allowed) ones shared with them; or the cards shared with one space.
    // Each is read through the asker's own client, so sharing rules apply on every call.
    async cards(): Promise<CardItem[]> {
      if ("spaceId" in scope) {
        const { data, error } = await client.rpc("list_space_cards", { p_space: scope.spaceId });
        if (error) throw new Error("planner_unavailable");
        return (data as SharedRow[]).map((c) => ({ id: c.card_id, from: `@${c.owner_username}`, kind: c.kind, prompt: c.prompt, answer: c.answer, sharing: "Shared with this space" }));
      }
      const own = await client.from("understanding_cards").select("id, kind, prompt, answer").eq("owner_id", scope.userId).order("updated_at", { ascending: false }).limit(100);
      if (own.error) throw new Error("planner_unavailable");
      const items: CardItem[] = (own.data as { id: string; kind: string; prompt: string; answer: string }[]).map((c) => ({ ...c, from: "you", sharing: "Your own card" }));
      if (options.sharedWithMe) {
        const shared = await client.rpc("list_cards_shared_with_me");
        if (shared.error) throw new Error("planner_unavailable");
        items.push(...(shared.data as SharedRow[]).map((c) => ({
          id: c.card_id, from: `@${c.owner_username}`, kind: c.kind, prompt: c.prompt, answer: c.answer,
          sharing: c.via_space ? `Shared with ${c.via_space}` : "Shared with you",
        })));
      }
      return items;
    },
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

/**
 * What the Shared Agent may read for one space. With Vertex AI it reads reminders, events and
 * cards. In free-tier test mode it reads cards only: reminder and event text could have been
 * written by a former member who is not on the test list, while a card is returned only while
 * its owner is a current member, and test mode already requires every member to be listed.
 */
export function spacePlanner(client: SupabaseClient, spaceId: string, provider: "vertex" | "developer"): Planner {
  const reader = plannerReader(client, { spaceId });
  if (provider === "vertex") return reader;
  return { reminders: async () => [], events: async () => [], cards: reader.cards };
}
