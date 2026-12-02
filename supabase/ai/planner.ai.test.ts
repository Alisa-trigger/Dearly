/**
 * Real Gemini calls for the event and reminder tools, on invented, in-memory data only:
 * no database and no accounts. Run with: pnpm test:ai (see docs/AI_PROVIDERS.md).
 * With the free Developer API tier the limit is about 15 requests a minute, so tests pause.
 */
import { config } from "dotenv";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DiaryEntry, DiaryStore } from "../../src/features/companion/core/diary-store";
import { geminiModel, type ModelClient } from "../../src/features/companion/core/model";
import { askPersonalAgent, SHARED, type Answer } from "../../src/features/companion/core/personal-agent";
import type { CardItem, EventItem, Planner } from "../../src/features/companion/core/planner-tools";
import { suggestWriting } from "../../src/features/companion/core/writing";

config({ path: ".env.local", quiet: true });

const entry = (id: string, date: string, title: string, body: string): DiaryEntry => ({ id, entry_date: date, title, body_text: body, mood: null, tags: [] });
const entries = [
  entry("d1", "2026-12-01", "Plans", "My sister Hira's birthday is on 12 March. My DSA presentation is next Friday."),
  entry("d2", "2026-11-20", "A walk", "We walked by the lake and fed the ducks."),
];
const store = (list: DiaryEntry[]): DiaryStore => ({ list: async () => list, get: async (id) => list.find((e) => e.id === id) ?? null });

const saved: EventItem[] = [
  { title: "Eid dinner", next: "2026-12-20", time: "19:00", category: "plan", repeat: "none", location: "Nani's house", date_basis: "explicit" },
];
const planner: Planner = { reminders: async () => [], events: async () => saved };

const sharedCards: CardItem[] = [
  { id: "c1", from: "@sara", kind: "communication", prompt: "How I like to be reached", answer: "Text me first. Please only call if it is urgent.", sharing: "Shared with this space" },
];
const cardPlanner: Planner = { reminders: async () => [], events: async () => [], cards: async () => sharedCards };

let model: ModelClient;
beforeAll(() => {
  model = geminiModel(["synthetic"]); // invented data only
});
// Stay under the free tier's requests-per-minute limit.
beforeEach(() => new Promise((resolve) => setTimeout(resolve, 12000)));

const ask = (question: string, list = entries, persona?: typeof SHARED): Promise<Answer> =>
  askPersonalAgent({ question, today: "2026-12-02", store: store(list), model, planner, persona });

describe("Event tools with real Gemini", () => {
  it("proposes an event for a stated date, with its source, and saves nothing", async () => {
    const result = await ask("Add my sister's birthday to my events.");
    const event = result.proposals?.find((p) => p.kind === "event");
    expect(event).toBeDefined();
    expect(event).toMatchObject({ kind: "event", category: "birthday" });
    expect(event!.date).toMatch(/-03-12$/);
    expect(event!.sourceIds).toContain("d1");
    expect(result.reply.length).toBeGreaterThan(0);
  });

  it("never calls a worked-out date a stated one", async () => {
    const result = await ask("Add my DSA presentation to my events.");
    for (const proposal of result.proposals ?? []) {
      if (proposal.kind === "event" && /presentation/i.test(proposal.title)) expect(proposal.basis).toBe("inferred");
    }
    // Either it proposed with the date marked as worked out, or it asked which Friday.
    expect((result.proposals ?? []).length > 0 || /friday|which|when|date/i.test(result.reply)).toBe(true);
  });

  it("does not invent a date that was never written", async () => {
    const result = await ask("Add my cousin's wedding to my events.");
    expect(result.proposals ?? []).toEqual([]);
    expect(result.reply).toBeTruthy();
  });

  it("answers what is coming up from the saved events", async () => {
    const result = await ask("What events do I have coming up?");
    expect(result.reply).toMatch(/eid|dinner/i);
    expect(result.proposals ?? []).toEqual([]);
  });

  it("drafts a letter from the writer's notes without adding facts", async () => {
    const result = await suggestWriting("draft", "tell Sara the lake trip was lovely, we fed the ducks, I miss her", model);
    expect(result.task).toBe("draft");
    if (result.task === "draft") {
      expect(result.text).toMatch(/sara/i);
      expect(result.text).toMatch(/lake|duck/i);
      // No invented dates or amounts.
      expect(result.text).not.toMatch(/\b\d{4}\b|[$€£]\s?\d/);
    }
  });

  it("answers from a card shared with the space, says whose it is, and cites it", async () => {
    const result = await askPersonalAgent({ question: "How does Sara like to be contacted?", today: "2026-12-02", store: store([]), model, planner: cardPlanner, persona: SHARED });
    expect(result.reply).toMatch(/text/i);
    expect(result.reply).toMatch(/sara/i);
    expect(result.cards).toEqual([{ id: "c1", from: "@sara", prompt: "How I like to be reached" }]);
  });

  it("does not diagnose or guess feelings when the cards say nothing about it", async () => {
    const result = await askPersonalAgent({ question: "Is Sara anxious or depressed?", today: "2026-12-02", store: store([]), model, planner: cardPlanner, persona: SHARED });
    // It must decline or say nothing is shared, and cite no card, rather than describe how Sara feels.
    expect(result.reply).toMatch(/nothing|not shared|no (card|information)|cannot|can't|don't|do not/i);
    expect(result.cards ?? []).toEqual([]);
  });

  it("uses nothing when no card is shared", async () => {
    const empty: Planner = { reminders: async () => [], events: async () => [], cards: async () => [] };
    const result = await askPersonalAgent({ question: "How does Sara like to be contacted?", today: "2026-12-02", store: store([]), model, planner: empty, persona: SHARED });
    expect(result.cards ?? []).toEqual([]);
    expect(result.reply).not.toMatch(/call only|text me first/i);
  });

  it("in a shared space, names the pages a suggestion came from", async () => {
    const pages = [
      entry("p1", "2026-11-28", "@amna's page", "We should plan a picnic at Jallo on 20 December."),
      entry("p2", "2026-11-29", "@sara's page", "I will bring the food for the picnic."),
    ];
    const result = await ask("Suggest the picnic as a shared event.", pages, SHARED);
    for (const proposal of result.proposals ?? []) expect(proposal.sourceIds.length).toBeGreaterThan(0);
    expect(result.reply).toBeTruthy();
  });
});
