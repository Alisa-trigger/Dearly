/** Understanding Cards and the agents, with a scripted model. Not evidence of what a real model does. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { suggestPrompts } from "./card-prompts";
import type { DiaryStore } from "./diary-store";
import type { Content, ModelClient } from "./model";
import { askPersonalAgent, NOT_FOUND, SHARED } from "./personal-agent";
import { plannerReader, spacePlanner } from "./planner-store";
import type { CardItem, Planner } from "./planner-tools";

const store: DiaryStore = { list: async () => [], get: async () => null };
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
const cards: CardItem[] = [
  { id: "c1", from: "@sara", kind: "communication", prompt: "How I like to be reached", answer: "Text first. Call only if urgent.", sharing: "Shared with this space" },
];
const planner = (withCards = true): Planner => ({ reminders: async () => [], events: async () => [], ...(withCards ? { cards: async () => cards } : {}) });
const ask = (model: ModelClient, p: Planner = planner(), persona?: typeof SHARED) =>
  askPersonalAgent({ question: "How does Sara like to be contacted?", today: "2026-12-02", store, model, planner: p, persona });

describe("the agent and Understanding Cards", () => {
  it("offers the card tool and its rules only to an agent that may read cards", async () => {
    const without = scripted(call("answer", { reply: "ok", uses_diary: false, source_ids: [] }));
    await ask(without.model, planner(false));
    expect(without.seen[0].allowed).not.toContain("list_understanding_cards");
    expect(without.seen[0].system).not.toContain("Understanding Cards");
    const given = scripted(call("answer", { reply: "ok", uses_diary: false, source_ids: [] }));
    await ask(given.model);
    expect(given.seen[0].allowed).toContain("list_understanding_cards");
    expect(given.seen[0].system).toMatch(/Never diagnose, never guess/);
  });

  it("shows the model the cards, and cites only a card a tool returned", async () => {
    const script = scripted(call("list_understanding_cards", {}), call("answer", { reply: "@sara says: text first, call only if urgent.", uses_diary: true, source_ids: ["c1"] }));
    const result = await ask(script.model, planner(), SHARED);
    expect(JSON.stringify(script.seen[1].contents)).toContain("Text first. Call only if urgent.");
    expect(result.found).toBe(true);
    expect(result.cards).toEqual([{ id: "c1", from: "@sara", prompt: "How I like to be reached" }]);
  });

  it("refuses a claim that cites a card nobody returned", async () => {
    const script = scripted(call("answer", { reply: "Sara loves loud calls.", uses_diary: true, source_ids: ["c-invented"] }));
    const result = await ask(script.model);
    expect(result).toMatchObject({ reply: NOT_FOUND, found: false });
    expect(result.cards).toBeUndefined();
    const again = scripted(call("list_understanding_cards", {}), call("answer", { reply: "Sara is anxious.", uses_diary: true, source_ids: ["c-invented"] }));
    expect((await ask(again.model)).reply).toBe(NOT_FOUND);
  });

  it("does not show cards when the reply uses none", async () => {
    const script = scripted(call("list_understanding_cards", {}), call("answer", { reply: "Here is a general tip.", uses_diary: false, source_ids: ["c1"] }));
    const result = await ask(script.model);
    expect(result.cards).toBeUndefined();
    expect(result.reply).toBe("Here is a general tip.");
  });
});

/** Stands in for the database; records what was asked. */
function client(opts: { own?: unknown[]; shared?: unknown[]; space?: unknown[] }) {
  const asked: string[] = [];
  const query = (rows: unknown[]) => {
    const q = { eq: () => q, order: () => q, limit: async () => ({ data: rows, error: null }) };
    return q;
  };
  const stub = {
    from: (table: string) => (asked.push(`table:${table}`), { select: () => query(opts.own ?? []) }),
    rpc: async (name: string) => (asked.push(`rpc:${name}`), { data: name === "list_space_cards" ? (opts.space ?? []) : (opts.shared ?? []), error: null }),
  } as unknown as SupabaseClient;
  return { stub, asked };
}
const shared = [{ card_id: "s1", owner_username: "sara", kind: "upset", prompt: "What helps", answer: "Quiet.", via_space: null }];

describe("which cards each agent may read", () => {
  it("the Personal Agent reads its owner's cards, and shared ones only when allowed", async () => {
    const own = [{ id: "o1", kind: "favourites", prompt: "Favourites", answer: "Mangoes." }];
    const closed = client({ own, shared });
    const [mine] = await Promise.all([plannerReader(closed.stub, { userId: "u" }).cards!()]);
    expect(mine.map((c) => c.id)).toEqual(["o1"]);
    expect(closed.asked).toEqual(["table:understanding_cards"]);
    const open = client({ own, shared });
    const both = await plannerReader(open.stub, { userId: "u" }, { sharedWithMe: true }).cards!();
    expect(both.map((c) => [c.id, c.from, c.sharing])).toEqual([["o1", "you", "Your own card"], ["s1", "@sara", "Shared with you"]]);
  });

  it("the Shared Agent reads only the cards shared with its space, never a person's private ones", async () => {
    const db = client({ own: [{ id: "private", kind: "other", prompt: "p", answer: "a" }], space: [{ card_id: "sp1", owner_username: "amna", kind: "communication", prompt: "How", answer: "Text." }] });
    const items = await plannerReader(db.stub, { spaceId: "space" }).cards!();
    expect(items).toEqual([{ id: "sp1", from: "@amna", kind: "communication", prompt: "How", answer: "Text.", sharing: "Shared with this space" }]);
    expect(db.asked).toEqual(["rpc:list_space_cards"]);
  });
});

describe("suggested questions", () => {
  const model = (reply: unknown): { model: ModelClient; sent: string[] } => {
    const sent: string[] = [];
    return { sent, model: { generate: () => Promise.reject(new Error("unused")), json: async ({ text }) => (sent.push(text), reply) } };
  };

  it("sends only the name of the kind, and returns at most three questions", async () => {
    const { model: m, sent } = model({ questions: ["What helps you unwind?", "How do you like to be reached?", "What makes a good day?", "A fourth one here?"] });
    expect(await suggestPrompts("upset", m)).toHaveLength(3);
    expect(sent).toEqual(["Kind of card: When I am upset"]);
  });

  it.each([{}, { questions: [] }, { questions: ["no"] }, "text"])("refuses a malformed reply %#", async (reply) => {
    await expect(suggestPrompts("other", model(reply).model)).rejects.toThrow("ai_bad_response");
  });
});

describe("the Shared Agent in free-tier test mode", () => {
  const space = [{ card_id: "sp1", owner_username: "amna", kind: "communication", prompt: "How", answer: "Text." }];

  it("is given the space's cards, but no reminder or event text", async () => {
    const db = client({ space });
    const planner = spacePlanner(db.stub, "space", "developer");
    expect((await planner.cards!()).map((c) => c.id)).toEqual(["sp1"]);
    expect(await planner.reminders()).toEqual([]);
    expect(await planner.events("2026-12-02")).toEqual([]);
    // Nothing about reminders or events was even requested.
    expect(db.asked).toEqual(["rpc:list_space_cards"]);
  });

  it("is given everything with Vertex AI", async () => {
    const db = client({ space });
    const planner = spacePlanner(db.stub, "space", "vertex");
    await planner.reminders();
    expect(db.asked).toContain("table:reminders");
    expect(planner.cards).toBeDefined();
  });
});
