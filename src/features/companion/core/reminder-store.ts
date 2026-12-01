/**
 * What an agent may read about reminders, through the asker's own client, so Row
 * Level Security applies. The Personal Agent reads personal reminders only; the
 * Shared Agent reads one space's only.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatDue } from "@/features/reminders/format";
import type { ReminderItem, ReminderReader } from "./reminder-tools";

type Row = { title: string; due_at: string; timezone: string; repeat: string; status: string };

export function reminderReader(client: SupabaseClient, scope: { userId: string } | { spaceId: string }): ReminderReader {
  return {
    async list(): Promise<ReminderItem[]> {
      const base = client.from("reminders").select("title, due_at, timezone, repeat, status");
      const { data, error } = await ("userId" in scope ? base.eq("owner_id", scope.userId) : base.eq("space_id", scope.spaceId))
        .order("due_at")
        .limit(50);
      if (error) throw new Error("reminders_unavailable");
      return (data as Row[]).map((row) => ({
        title: row.title,
        when: `${formatDue(row.due_at, row.timezone)} (${row.timezone})`,
        repeat: row.repeat,
        status: row.status,
      }));
    },
  };
}
