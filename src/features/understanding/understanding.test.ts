import { describe, expect, it } from "vitest";
import { cardMessage, cardSchema, KIND_INFO, KINDS, shareSchema } from "./schemas";

const id = "00000000-0000-4000-8000-000000000001";

describe("card input", () => {
  const good = { kind: "communication", prompt: " How I like to be reached ", answer: " Text first. " };

  it("cleans a valid card", () => {
    expect(cardSchema.parse({ ...good, id: "" })).toMatchObject({ prompt: "How I like to be reached", answer: "Text first.", id: null });
  });

  it.each([{ kind: "mood" }, { prompt: " " }, { answer: " " }, { answer: "x".repeat(2001) }, { prompt: "x".repeat(201) }, { id: "1 or 1=1" }])("rejects %o", (change) => {
    expect(cardSchema.safeParse({ ...good, ...change }).success).toBe(false);
  });

  it("has a usual question for every kind except 'something else'", () => {
    for (const kind of KINDS) expect(KIND_INFO[kind].label.length).toBeGreaterThan(0);
    expect(KINDS.filter((kind) => KIND_INFO[kind].prompt === "")).toEqual(["other"]);
  });
});

describe("sharing input", () => {
  it("needs exactly one of a person or a space", () => {
    expect(shareSchema.safeParse({ id, username: " Sara ", space: "" }).success).toBe(true);
    expect(shareSchema.parse({ id, username: " Sara ", space: "" }).username).toBe("sara");
    expect(shareSchema.safeParse({ id, username: "", space: id }).success).toBe(true);
    expect(shareSchema.safeParse({ id, username: "", space: "" }).success).toBe(false);
    expect(shareSchema.safeParse({ id, username: "sara", space: id }).success).toBe(false);
    expect(shareSchema.safeParse({ id: "nope", username: "sara" }).success).toBe(false);
  });

  it("explains refusals in words", () => {
    expect(cardMessage("not_eligible")).toMatch(/share a space/);
    expect(cardMessage("anything else")).toMatch(/try again/);
  });
});
