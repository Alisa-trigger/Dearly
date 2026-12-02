import "server-only";
import { requireUser } from "@/lib/auth/require-user";
import type { Occurrence } from "./format";

/** Before the events migration the function does not exist, so the pages explain instead of failing. */
const MISSING = new Set(["PGRST202", "PGRST205", "42883", "42P01"]);

export async function listOccurrences(from: string, to: string, filter: { space?: string | null; category?: string | null } = {}) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("list_event_occurrences", {
    p_from: from, p_to: to, p_space: filter.space ?? null, p_category: filter.category ?? null,
  });
  if (error) {
    if (error.code && MISSING.has(error.code)) return { ready: false as const, items: [] as Occurrence[] };
    throw new Error("Could not load events.");
  }
  return { ready: true as const, items: data as Occurrence[] };
}

export type EventSource = { kind: "entry" | "page"; href: string; label: string };
export type EventDetail = {
  id: string; title: string; description: string; location: string; category: string; starts_on: string;
  starts_at: string | null; timezone: string; repeat: string; date_basis: string; space_id: string | null;
  created_by: string | null; owner_id: string | null; sources: EventSource[];
};

type Raw = Omit<EventDetail, "sources" | "owner_id"> & {
  owner_id: string | null;
  event_sources: { entry_id: string | null; page_id: string | null; diary_entries: { title: string | null } | null; book_pages: { spread_id: string } | null }[];
};

/** The rows behind some occurrences: what to edit, and where each came from. */
export async function eventDetails(ids: string[]): Promise<Map<string, EventDetail>> {
  const result = new Map<string, EventDetail>();
  if (!ids.length) return result;
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("events")
    .select("id, title, description, location, category, starts_on, starts_at, timezone, repeat, date_basis, space_id, created_by, owner_id, event_sources(entry_id, page_id, diary_entries(title), book_pages(spread_id))")
    .in("id", ids);
  if (error) throw new Error("Could not load events.");
  for (const row of data as unknown as Raw[]) {
    const sources = row.event_sources.map((s): EventSource =>
      s.entry_id
        ? { kind: "entry", href: `/diary/${s.entry_id}`, label: s.diary_entries?.title || "Diary entry" }
        : { kind: "page", href: `/our-diary/${row.space_id}?spread=${s.book_pages?.spread_id ?? ""}`, label: "Shared page" },
    );
    const { event_sources: _unused, ...rest } = row;
    void _unused;
    result.set(row.id, { ...rest, sources });
  }
  return result;
}
