/** The rules around the model, with a scripted model. Not evidence of what a real model does. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { DiaryStore } from "./diary-store";
import type { Content, ModelClient } from "./model";
import { askPersonalAgent, SHARED } from "./personal-agent";
import { plannerReader } from "./planner-store";
import { makeProposal, type Planner } from "./planner-tools";
import { nextOccurrence } from "@/features/events/format";

const store: DiaryStore = {
  list: async () => [
    { id: "e1", entry_date: "2026-03-12", title: "Sister", body_text: "Hira's birthday is 12 March.", mood: null, tags: [] },
    { id: "e2", entry_date: "2026-03-13", title: "Plans", body_text: "Exam on 20 March.", mood: null, tags: [] },
  ],
  get: async () => null,
};
const call = (name: string, args: Record<string, unknown>) => ({ role: "model", parts: [{ functionCall: { name, args } }] });
function scripted(...replies: ReturnType<typeof call>[]) {
  const seen: { contents: Content[]; allowed: string[]; system: string }[] = [];
  let i = 0;
  const model: ModelClient = {
    generate: async ({ contents, allowed, system }) => (seen.push({ contents: [...contents], allowed, system }), replies[Math.min(i++, replies.length - 1)]),
    json: async () => ({}),
  };
  return { model, seen };
}
const planner: Planner = {
  reminders: async () => [{ title: "Pay fee", when: "Mon", repeat: "none", status: "active" }],
  events: async () => [{ title: "Hira's birthday", next: "2027-03-12", time: null, category: "birthday", repeat: "yearly", location: "", date_basis: "explicit" }],
};
const answer = call("answer", { reply: "Here it is.", uses_diary: false, source_ids: [] });
const run = (model: ModelClient, persona?: typeof SHARED) =>
  askPersonalAgent({ question: "Hira birthday exam", today: "2026-12-01", store, model, planner, persona });

describe("planner tools", () => {
  it("are offered only when a planner is given", async () => {
    const without = scripted(answer);
    await askPersonalAgent({ question: "q", today: "2026-12-01", store, model: without.model });
    for (const name of ["list_events", "propose_event", "propose_reminder", "list_reminders"]) expect(without.seen[0].allowed).not.toContain(name);
    expect(without.seen[0].system).not.toContain("propose_event");
    for (const persona of [undefined, SHARED]) {
      const given = scripted(answer);
      await run(given.model, persona);
      expect(given.seen[0].allowed).toEqual(expect.arrayContaining(["list_reminders", "list_events", "propose_reminder", "propose_event"]));
    }
  });

  it("show saved events and reminders to the model, and return proposals without saving", async () => {
    const script = scripted(
      call("list_events", {}), call("list_reminders", {}),
      call("propose_event", { title: "Exam", date: "2027-03-20", category: "exam", basis: "explicit", source_ids: ["e2"] }),
      call("propose_reminder", { title: "Study", date: "2027-03-19", time: "18:00", source_ids: ["e2"] }),
      answer,
    );
    const result = await run(script.model);
    expect(JSON.stringify(script.seen[1].contents)).toContain("Hira's birthday");
    expect(JSON.stringify(script.seen[2].contents)).toContain("Pay fee");
    expect(JSON.stringify(script.seen[3].contents)).toContain("NOT saved");
    expect(result.proposals).toEqual([
      { kind: "event", title: "Exam", date: "2027-03-20", time: null, category: "exam", repeat: "none", basis: "explicit", sourceIds: ["e2"] },
      { kind: "reminder", title: "Study", date: "2027-03-19", time: "18:00", repeat: "none", sourceIds: ["e2"] },
    ]);
  });

  it("rejects an invented or unclear date, so the agent must ask instead", async () => {
    const script = scripted(
      call("propose_event", { title: "Presentation", date: "next Friday", category: "exam", basis: "inferred" }),
      call("propose_event", { title: "Presentation", date: "2027-02-30", category: "exam", basis: "inferred" }),
      call("propose_event", { title: "Presentation", category: "exam", basis: "inferred" }),
      call("answer", { reply: "Which Friday do you mean?", uses_diary: false, source_ids: [] }),
    );
    const result = await run(script.model);
    expect(result.proposals).toBeUndefined();
    expect(JSON.stringify(script.seen[1].contents)).toContain("If the day is unclear, ask");
    expect(result.reply).toBe("Which Friday do you mean?");
  });

  it("keeps every source the tools returned, and drops ones they did not", () => {
    const seen = (id: string) => ["e1", "e2"].includes(id);
    expect(makeProposal("event", { title: "T", date: "2027-01-01", category: "plan", basis: "inferred", source_ids: ["e1", "e2", "e1", "someone-elses"] }, seen))
      .toMatchObject({ sourceIds: ["e1", "e2"] });
    expect(makeProposal("event", { title: "T", date: "2027-01-01", category: "party" }, seen)).toBeNull();
    expect(makeProposal("reminder", { title: "T", date: "2027-01-01", repeat: "hourly" }, seen)).toBeNull();
    expect(makeProposal("event", { title: "T", date: "2027-01-01", time: "25:00" }, seen)).toBeNull();
  });

  it("requires traceable sources in a shared space once pages were shown", async () => {
    const date = { title: "Picnic", date: "2027-03-12", category: "plan", basis: "inferred" };
    const shared = scripted(call("propose_event", date), call("propose_event", { ...date, source_ids: ["e1", "e2"] }), answer);
    const result = await run(shared.model, SHARED);
    expect(JSON.stringify(shared.seen[1].contents)).toContain("give source_ids");
    expect(result.proposals).toMatchObject([{ kind: "event", sourceIds: ["e1", "e2"] }]);

    // The Personal Agent has no such rule: private entries are never shared.
    const own = scripted(call("propose_event", date), answer);
    expect((await run(own.model)).proposals).toHaveLength(1);
  });
});

/** Stands in for the database: all rows, and the pages currently in memories. */
function client(tables: Record<string, unknown[]>, consented: string[]) {
  const query = (rows: unknown[]) => {
    const q = { eq: () => q, order: () => q, limit: async () => ({ data: rows, error: null }) };
    return q;
  };
  return {
    from: (table: string) => ({ select: () => query(tables[table]) }),
    rpc: async () => ({ data: consented.map((page_id) => ({ page_id })), error: null }),
  } as unknown as SupabaseClient;
}
const reminderRow = (title: string, pages: string[]) =>
  ({ title, due_at: "2030-01-01T04:00:00Z", timezone: "Asia/Karachi", repeat: "none", status: "active", reminder_sources: pages.map((page_id) => ({ page_id })) });
const eventRow = (title: string, pages: string[], start = "2030-03-12", repeat = "none") =>
  ({ title, starts_on: start, starts_at: null, category: "plan", repeat, location: "", date_basis: "explicit", event_sources: pages.map((page_id) => ({ page_id })) });

describe("what the Shared Agent may read about reminders and events", () => {
  const tables = {
    reminders: [reminderRow("typed by hand", []), reminderRow("one page", ["p1"]), reminderRow("two pages", ["p1", "p2"]), reminderRow("withdrawn page", ["p3"])],
    events: [eventRow("typed event", []), eventRow("one page event", ["p1"]), eventRow("two page event", ["p1", "p2"]), eventRow("withdrawn event", ["p3"])],
  };
  const titles = async (consented: string[]) => {
    const reader = plannerReader(client(tables, consented), { spaceId: "s" });
    return [(await reader.reminders()).map((r) => r.title), (await reader.events("2026-12-01")).map((e) => e.title)];
  };

  it("leaves out anything with even one source page no longer in memories", async () => {
    expect(await titles(["p1", "p2"])).toEqual([["typed by hand", "one page", "two pages"], ["typed event", "one page event", "two page event"]]);
    // Withdrawing p2 hides what was taken from p1 AND p2, though p1 is still consented.
    expect(await titles(["p1"])).toEqual([["typed by hand", "one page"], ["typed event", "one page event"]]);
    expect(await titles([])).toEqual([["typed by hand"], ["typed event"]]);
    // Permission given again: readable again.
    expect((await titles(["p1", "p2", "p3"]))[0]).toHaveLength(4);
  });

  it("passes on no ids, notes or sources", async () => {
    const reader = plannerReader(client(tables, ["p1"]), { spaceId: "s" });
    expect(Object.keys((await reader.reminders())[0]).sort()).toEqual(["repeat", "status", "title", "when"]);
    expect(Object.keys((await reader.events("2026-12-01"))[0]).sort()).toEqual(["category", "date_basis", "location", "next", "repeat", "time", "title"]);
  });

  it("reads a person's own items without the consent check", async () => {
    const reader = plannerReader(client(tables, []), { userId: "u" });
    expect(await reader.reminders()).toHaveLength(4);
  });
});

describe("next occurrence of an event", () => {
  it("handles one-off, repeating and month-end dates", () => {
    expect(nextOccurrence("2030-03-12", "none", "2026-12-01")).toBe("2030-03-12");
    expect(nextOccurrence("2020-03-12", "none", "2026-12-01")).toBeNull();
    expect(nextOccurrence("2000-03-12", "yearly", "2026-12-01")).toBe("2027-03-12");
    expect(nextOccurrence("2000-03-12", "yearly", "2027-03-12")).toBe("2027-03-12");
    expect(nextOccurrence("2028-02-29", "yearly", "2029-01-01")).toBe("2029-02-28");
    expect(nextOccurrence("2026-01-31", "monthly", "2026-02-01")).toBe("2026-02-28");
    expect(nextOccurrence("2026-01-31", "monthly", "2026-03-01")).toBe("2026-03-31");
    expect(nextOccurrence("2026-11-30", "weekly", "2026-12-02")).toBe("2026-12-07");
    expect(nextOccurrence("2020-01-01", "daily", "2026-12-01")).toBe("2026-12-01");
  });
});
