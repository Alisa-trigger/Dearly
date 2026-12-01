/**
 * What an agent may read about reminders, through the asker's own client, so Row
 * Level Security applies. The Personal Agent reads personal reminders only; the
 * Shared Agent reads one space's only.
 *
 * A saved reminder stays after its page leaves memories (people still see it), but
 * the Shared Agent reads it only while that page is consented. Otherwise the words
 * taken from the page would still reach the AI.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatDue } from "@/features/reminders/format";
import type { ReminderItem, ReminderReader } from "./reminder-tools";

type Row = { title: string; due_at: string; timezone: string; repeat: string; status: string; source_page_id: string | null };

export function reminderReader(client: SupabaseClient, scope: { userId: string } | { spaceId: string }): ReminderReader {
  /** Pages whose words may reach the Shared Agent right now. */
  async function consented(spaceId: string) {
    const { data, error } = await client.rpc("list_shared_memories", { p_space: spaceId });
    if (error) throw new Error("reminders_unavailable");
    return new Set((data as { page_id: string }[]).map((row) => row.page_id));
  }

  return {
    async list(): Promise<ReminderItem[]> {
      const base = client.from("reminders").select("title, due_at, timezone, repeat, status, source_page_id");
      const { data, error } = await ("userId" in scope ? base.eq("owner_id", scope.userId) : base.eq("space_id", scope.spaceId))
        .order("due_at")
        .limit(50);
      if (error) throw new Error("reminders_unavailable");
      let rows = data as Row[];
      if ("spaceId" in scope && rows.some((row) => row.source_page_id)) {
        const allowed = await consented(scope.spaceId);
        rows = rows.filter((row) => !row.source_page_id || allowed.has(row.source_page_id));
      }
      // Only these fields leave: no ids, notes or source.
      return rows.map((row) => ({
        title: row.title,
        when: `${formatDue(row.due_at, row.timezone)} (${row.timezone})`,
        repeat: row.repeat,
        status: row.status,
      }));
    },
  };
}
