/**
 * The only way the Personal Companion reads a diary. It is built from the signed-in
 * user's own Supabase client, so Row Level Security applies to every query, and the
 * owner ID comes from the session, never from the model.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type DiaryEntry = {
  id: string;
  title: string | null;
  body_text: string;
  entry_date: string;
  mood: string | null;
  tags: string[];
};

export type DiaryStore = {
  list(range: { from?: string; to?: string }): Promise<DiaryEntry[]>;
  get(id: string): Promise<DiaryEntry | null>;
};

const COLUMNS = "id, title, body_text, entry_date, mood, tags";
const MAX_ENTRIES = 500;

export function supabaseDiaryStore(client: SupabaseClient, userId: string): DiaryStore {
  return {
    async list({ from, to }) {
      let query = client.from("diary_entries").select(COLUMNS).eq("owner_id", userId);
      if (from) query = query.gte("entry_date", from);
      if (to) query = query.lte("entry_date", to);
      const { data, error } = await query.order("entry_date", { ascending: false }).limit(MAX_ENTRIES);
      if (error) throw new Error("diary_unavailable");
      return data as DiaryEntry[];
    },
    async get(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data, error } = await client
        .from("diary_entries")
        .select(COLUMNS)
        .eq("owner_id", userId)
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error("diary_unavailable");
      return data as DiaryEntry | null;
    },
  };
}
