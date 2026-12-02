import "server-only";
import { requireUser } from "@/lib/auth/require-user";
import { readCompanion, type Companion } from "./schema";

const MISSING = new Set(["PGRST205", "42P01", "PGRST202"]);

/** The signed-in person's own companion, and how many entries they have written (for unlocks). */
export async function getCompanion(): Promise<{ ready: boolean; companion: Companion | null; entries: number }> {
  const { supabase, userId } = await requireUser();
  const [row, count] = await Promise.all([
    supabase.from("companion_profiles").select("name, species, config").eq("owner_id", userId).maybeSingle(),
    supabase.from("diary_entries").select("id", { count: "exact", head: true }).eq("owner_id", userId),
  ]);
  if (row.error) {
    if (row.error.code && MISSING.has(row.error.code)) return { ready: false, companion: null, entries: 0 };
    throw new Error("Could not load your companion.");
  }
  return { ready: true, companion: row.data ? readCompanion(row.data) : null, entries: count.count ?? 0 };
}

/** Only counts of what is coming, never titles: the companion has no use for them. */
export async function upcomingCounts(todayDate: string, tomorrowDate: string): Promise<{ today: number; tomorrow: number }> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("list_event_occurrences", { p_from: todayDate, p_to: tomorrowDate, p_space: null, p_category: null });
  if (error || !data) return { today: 0, tomorrow: 0 };
  const rows = data as { on_date: string; space_id: string | null }[];
  // Personal events only: a shared event is not the companion's to announce.
  const mine = rows.filter((r) => r.space_id === null);
  return { today: mine.filter((r) => r.on_date === todayDate).length, tomorrow: mine.filter((r) => r.on_date === tomorrowDate).length };
}
