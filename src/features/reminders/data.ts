import "server-only";
import { requireUser } from "@/lib/auth/require-user";
import type { Repeat } from "./schemas";

export type Reminder = {
  id: string;
  owner_id: string | null;
  space_id: string | null;
  created_by: string | null;
  title: string;
  notes: string;
  anchor_local: string;
  timezone: string;
  repeat: Repeat;
  due_at: string;
  status: "active" | "done";
  source_entry_id: string | null;
  event_id: string | null;
  /** Every shared page it came from. */
  source_page_ids: string[];
};

const COLUMNS = "id, owner_id, space_id, created_by, title, notes, anchor_local, timezone, repeat, due_at, status, source_entry_id, event_id, reminder_sources(page_id)";

type Raw = Omit<Reminder, "source_page_ids"> & { reminder_sources: { page_id: string }[] };

/**
 * Reminders the signed-in person may see (Row Level Security decides), with each
 * one's history. `ready` is false until the reminders migration has been applied.
 */
export async function listReminders() {
  const { supabase, userId } = await requireUser();
  const reminders = await supabase.from("reminders").select(COLUMNS).order("due_at").limit(500);
  if (reminders.error) {
    if (reminders.error.code === "42P01" || reminders.error.code === "PGRST205") {
      return { ready: false as const, userId, items: [] as Reminder[], history: [] };
    }
    throw new Error("Could not load your reminders.");
  }
  const history = await supabase
    .from("reminder_events")
    .select("id, reminder_id, due_at, completed_at, reopened_at")
    .order("completed_at", { ascending: false })
    .limit(50);
  if (history.error) throw new Error("Could not load reminder history.");
  const items = (reminders.data as unknown as Raw[]).map(({ reminder_sources, ...rest }) => ({ ...rest, source_page_ids: reminder_sources.map((s) => s.page_id) }));
  return { ready: true as const, userId, items, history: history.data };
}

/** How many reminders would be deleted together with this diary entry. */
export async function countLinkedReminders(entryId: string): Promise<number> {
  const { supabase, userId } = await requireUser();
  const { count, error } = await supabase
    .from("reminders")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", userId)
    .eq("source_entry_id", entryId);
  // Before the reminders migration there is nothing to count.
  return error ? 0 : (count ?? 0);
}
