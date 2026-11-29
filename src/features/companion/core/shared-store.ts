/**
 * The only thing the Shared Memory Companion can read: pages their authors added to
 * memories, that the asking person may read, in one space. The database function
 * applies membership, history access and consent on every call, as that person.
 * It has no access to any private diary table.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DiaryEntry, DiaryStore } from "./diary-store";

type Row = { page_id: string; spread_id: string; spread_date: string; title: string | null; author_username: string; body_text: string };

export function sharedMemoryStore(client: SupabaseClient, spaceId: string) {
  const spreadOf = new Map<string, string>();

  async function load(from?: string, to?: string): Promise<DiaryEntry[]> {
    const { data, error } = await client.rpc("list_shared_memories", { p_space: spaceId, p_from: from ?? null, p_to: to ?? null });
    if (error) throw new Error("memories_unavailable");
    return (data as Row[]).map((row) => {
      spreadOf.set(row.page_id, row.spread_id);
      return {
        id: row.page_id,
        title: `@${row.author_username}'s page${row.title ? `: ${row.title}` : ""}`,
        body_text: row.body_text,
        entry_date: row.spread_date,
        mood: null,
        tags: [row.author_username],
      };
    });
  }

  const store: DiaryStore = {
    list: ({ from, to }) => load(from, to),
    // Read from the consented list again, never from the page table.
    get: async (id) => (await load()).find((entry) => entry.id === id) ?? null,
  };
  return { store, spreadOf };
}
