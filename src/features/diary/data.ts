import "server-only";
import { requireUser } from "@/lib/auth/require-user";
import { entryId } from "./schemas";

export type Entry = {
  id: string;
  title: string | null;
  body_text: string;
  entry_date: string;
  mood: string | null;
  tags: string[];
};

const COLUMNS = "id, title, body_text, entry_date, mood, tags";

// Every query runs as the signed-in user, so RLS limits it to their rows.
// The owner filter is a second safeguard.
export async function listEntries(): Promise<Entry[]> {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from("diary_entries")
    .select(COLUMNS)
    .eq("owner_id", userId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Could not load diary entries.");
  return data;
}

/** Returns null both for missing entries and for other people's. */
export async function getEntry(id: string): Promise<Entry | null> {
  const { supabase, userId } = await requireUser();
  if (!entryId.safeParse(id).success) return null;
  const { data, error } = await supabase
    .from("diary_entries")
    .select(COLUMNS)
    .eq("id", id)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load this entry.");
  return data;
}
