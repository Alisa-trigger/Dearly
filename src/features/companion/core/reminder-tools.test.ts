/** The rules around the model, with a scripted model. Not evidence of what a real model does. */
import { describe, expect, it } from "vitest";
import type { DiaryStore } from "./diary-store";
import type { Content, ModelClient } from "./model";
import { askPersonalAgent, SHARED } from "./personal-agent";
import { proposal, type ReminderReader } from "./reminder-tools";

const store: DiaryStore = {
  list: async () => [{ id: "e1", entry_date: "2026-03-12", title: "Sister", body_text: "Hira's birthday is 12 March.", mood: null, tags: [] }],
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
const reminders: ReminderReader = { list: async () => [{ title: "Pay fee", when: "Mon", repeat: "none", status: "active" }] };
const answer = call("answer", { reply: "Here it is.", uses_diary: false, source_ids: [] });

describe("reminder tools", () => {
  it("are offered only when a reader is given", async () => {
    const without = scripted(answer);
    await askPersonalAgent({ question: "q", today: "2026-12-01", store, model: without.model });
    expect(without.seen[0].allowed).not.toContain("propose_reminder");
    expect(without.seen[0].system).not.toContain("propose_reminder");
    for (const persona of [undefined, SHARED]) {
      const given = scripted(answer);
      await askPersonalAgent({ question: "q", today: "2026-12-01", store, model: given.model, reminders, persona });
      expect(given.seen[0].allowed).toEqual(expect.arrayContaining(["list_reminders", "propose_reminder"]));
    }
  });

  it("passes saved reminders to the model and returns proposals without saving", async () => {
    const run = scripted(call("list_reminders", {}), call("propose_reminder", { title: "Hira's birthday", date: "2027-03-12", repeat: "yearly" }), answer);
    const result = await askPersonalAgent({ question: "remind me", today: "2026-12-01", store, model: run.model, reminders });
    expect(JSON.stringify(run.seen[1].contents)).toContain("Pay fee");
    expect(JSON.stringify(run.seen[2].contents)).toContain("NOT saved");
    expect(result.proposals).toEqual([{ title: "Hira's birthday", date: "2027-03-12", time: "09:00", repeat: "yearly" }]);
  });

  it("requires a traceable source in a shared space once pages were shown", async () => {
    const date = { title: "Picnic", date: "2027-03-12" };
    const run = scripted(call("propose_reminder", date), call("propose_reminder", { ...date, source_id: "e1" }), answer);
    const result = await askPersonalAgent({ question: "Hira birthday", today: "2026-12-01", store, model: run.model, reminders, persona: SHARED });
    expect(JSON.stringify(run.seen[1].contents)).toContain("give source_id");
    expect(result.proposals).toEqual([{ ...date, time: "09:00", repeat: "none", sourceId: "e1" }]);

    // The Personal Agent has no such rule: private diary entries are never shared.
    const own = scripted(call("propose_reminder", date), answer);
    const personal = await askPersonalAgent({ question: "Hira birthday", today: "2026-12-01", store, model: own.model, reminders });
    expect(personal.proposals).toHaveLength(1);
  });

  it("drops malformed proposals and sources the tools never returned", () => {
    const seen = (id: string) => id === "e1";
    expect(proposal({ title: "x", date: "next week" }, seen)).toBeNull();
    expect(proposal({ title: "", date: "2027-01-01" }, seen)).toBeNull();
    expect(proposal({ title: "x", date: "2027-02-30" }, seen)).toBeNull();
    expect(proposal({ title: "x", date: "2027-01-01", repeat: "hourly" }, seen)).toBeNull();
    expect(proposal({ title: "x", date: "2027-01-01", source_id: "someone-elses" }, seen)).not.toHaveProperty("sourceId");
    expect(proposal({ title: "x", date: "2027-01-01", source_id: "e1" }, seen)).toMatchObject({ sourceId: "e1" });
  });
});
