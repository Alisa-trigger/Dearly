import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { reminderReader } from "./reminder-store";

const row = (title: string, source_page_id: string | null) =>
  ({ title, due_at: "2030-01-01T04:00:00Z", timezone: "Asia/Karachi", repeat: "none", status: "active", source_page_id });

/** Stands in for the database: all reminders, and the pages currently in memories. */
function client(rows: ReturnType<typeof row>[], consented: string[]) {
  const query = { eq: () => query, order: () => query, limit: async () => ({ data: rows, error: null }) };
  return {
    from: () => ({ select: () => query }),
    rpc: async () => ({ data: consented.map((page_id) => ({ page_id })), error: null }),
  } as unknown as SupabaseClient;
}
const titles = async (reader: ReturnType<typeof reminderReader>) => (await reader.list()).map((r) => r.title);
const rows = [row("typed by hand", null), row("from a consented page", "p1"), row("from a withdrawn page", "p2")];

describe("reminders the Shared Agent may read", () => {
  it("leaves out those taken from a page that is no longer in memories", async () => {
    expect(await titles(reminderReader(client(rows, ["p1"]), { spaceId: "s" }))).toEqual(["typed by hand", "from a consented page"]);
    expect(await titles(reminderReader(client(rows, []), { spaceId: "s" }))).toEqual(["typed by hand"]);
    // Permission given again: readable again.
    expect(await titles(reminderReader(client(rows, ["p1", "p2"]), { spaceId: "s" }))).toHaveLength(3);
  });

  it("passes on no ids or sources", async () => {
    const [first] = await reminderReader(client(rows, ["p1"]), { spaceId: "s" }).list();
    expect(Object.keys(first).sort()).toEqual(["repeat", "status", "title", "when"]);
  });
});
