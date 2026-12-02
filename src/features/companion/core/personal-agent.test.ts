/**
 * Checks the code around the model (access, citations, limits) with a scripted model.
 * This is not evidence that the AI works; see supabase/ai for real calls.
 */
import { describe, expect, it } from "vitest";
import type { DiaryEntry, DiaryStore } from "./diary-store";
import { findDates } from "./find-dates";
import type { Content, ModelClient } from "./model";
import { askPersonalAgent, NOT_FOUND } from "./personal-agent";
import { questionKeywords, searchEntries } from "./search";

const entry = (id: string, date: string, title: string, body: string): DiaryEntry =>
  ({ id, entry_date: date, title, body_text: body, mood: null, tags: [] });
const entries = [
  entry("e1", "2026-03-12", "Sister's birthday", "We went to Monal. It was raining."),
  entry("e2", "2026-04-01", "Exams", "Studied all night."),
];
const store: DiaryStore = {
  list: async () => entries,
  get: async (id) => entries.find((e) => e.id === id) ?? null,
};

const call = (name: string, args: Record<string, unknown>) => ({ role: "model", parts: [{ functionCall: { name, args } }] });
function scripted(...replies: ReturnType<typeof call>[]) {
  const seen: { contents: Content[]; allowed: string[] }[] = [];
  let i = 0;
  const model: ModelClient = {
    generate: async ({ contents, allowed }) => {
      seen.push({ contents: [...contents], allowed });
      return replies[Math.min(i++, replies.length - 1)];
    },
    json: async () => ({}),
  };
  return { model, seen };
}
const ask = (model: ModelClient) => askPersonalAgent({ question: "q", today: "2026-11-29", store, model });

describe("search", () => {
  it("ranks matches and falls back without pretending to match", () => {
    expect(searchEntries(entries, ["monal"]).entries.map((e) => e.id)).toEqual(["e1"]);
    expect(searchEntries(entries, ["zebra"])).toMatchObject({ matched: false });
    expect(searchEntries(entries, [], "oldest").entries[0].id).toBe("e1");
  });
});

describe("first search", () => {
  it("keeps only meaningful words", () => {
    expect(questionKeywords("Where did we go for my sister's birthday?")).toEqual(["sister", "birthday"]);
  });

  it("sends matching entries with the question, and nothing when none match", async () => {
    const answer = call("answer", { reply: "Monal.", uses_diary: true, source_ids: ["e1"] });
    const hit = scripted(answer);
    const result = await askPersonalAgent({ question: "sister birthday", today: "2026-11-29", store, model: hit.model });
    expect(result).toMatchObject({ found: true, searches: 1 });
    expect(JSON.stringify(hit.seen[0].contents)).toContain("It was raining");
    expect(JSON.stringify(hit.seen[0].contents)).not.toContain("Studied all night");

    const miss = scripted(call("answer", { reply: "Here is a draft.", uses_diary: false, source_ids: [] }));
    await askPersonalAgent({ question: "polish my poem about oceans", today: "2026-11-29", store, model: miss.model });
    expect(JSON.stringify(miss.seen[0].contents)).not.toMatch(/raining|Studied/);
  });
});

describe("personal agent guards", () => {
  it("returns sources only for entries the tools returned", async () => {
    const { model } = scripted(
      call("search_diary", { keywords: ["monal"] }),
      call("answer", { reply: "You went to Monal.", uses_diary: true, source_ids: ["e1", "someone-elses-id", "e2"] }),
    );
    const result = await ask(model);
    expect(result.sources.map((s) => s.id)).toEqual(["e1"]);
    expect(result.found).toBe(true);
  });

  it("hides a diary claim that has no real source", async () => {
    const { model } = scripted(call("answer", { reply: "You visited Paris.", uses_diary: true, source_ids: ["x"] }));
    expect(await ask(model)).toMatchObject({ reply: NOT_FOUND, sources: [], found: false });
  });

  it("gives the model no way to open an entry outside the store", async () => {
    const { model, seen } = scripted(
      call("open_entry", { id: "not-mine" }),
      call("answer", { reply: "Nothing.", uses_diary: false, source_ids: [] }),
    );
    await ask(model);
    expect(JSON.stringify(seen[1].contents.at(-1))).toContain("No such entry");
  });

  it("stops after a fixed number of tool rounds", async () => {
    const { model, seen } = scripted(call("search_diary", { keywords: ["a"] }));
    expect(await ask(model)).toMatchObject({ reply: NOT_FOUND, searches: 4 });
    expect(seen).toHaveLength(5);
    expect(seen.at(-1)?.allowed).toEqual(["answer"]);
  });

  it("keeps only date suggestions that quote the entry", async () => {
    const model: ModelClient = {
      generate: async () => call("answer", {}),
      json: async () => ({
        items: [
          { label: "Monal", category: "plan", date: "2026-03-12", basis: "explicit", quote: "went to  Monal" },
          { label: "Invented", category: "birthday", date: "2026-01-01", basis: "explicit", quote: "my cousin was born" },
          { label: "Bad", category: "party", date: null, basis: "explicit", quote: "raining" },
        ],
      }),
    };
    expect((await findDates(entries[0], model)).map((s) => s.label)).toEqual(["Monal"]);
  });

  it("calls a date stated only when the quoted words state it, and allows an unclear date", async () => {
    const e = entry("e3", "2026-03-10", "Plans", "My sister's birthday is March 12. My DSA presentation is next Friday. We should celebrate soon.");
    const model: ModelClient = {
      generate: async () => call("answer", {}),
      json: async () => ({
        items: [
          { label: "Sister's birthday", category: "birthday", date: "2027-03-12", basis: "explicit", quote: "birthday is March 12" },
          { label: "DSA presentation", category: "exam", date: "2026-03-13", basis: "explicit", quote: "presentation is next Friday" },
          { label: "Celebration", category: "plan", date: null, basis: "inferred", quote: "should celebrate soon" },
        ],
      }),
    };
    const found = await findDates(e, model);
    expect(found.map((s) => [s.label, s.date, s.basis])).toEqual([
      ["Sister's birthday", "2027-03-12", "explicit"],
      ["DSA presentation", "2026-03-13", "inferred"], // relative words: worked out, whatever the model said
      ["Celebration", null, "inferred"],
    ]);
  });
});
