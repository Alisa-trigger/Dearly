import { describe, expect, it } from "vitest";
import { entryId, entrySchema } from "./schemas";

const good = { title: " A day ", body_text: " Hello ", entry_date: "2026-11-29", mood: "", tags: "Family, family, , Rain" };

describe("diary input validation", () => {
  it("cleans a valid entry", () => {
    expect(entrySchema.parse(good)).toEqual({
      title: "A day",
      body_text: "Hello",
      entry_date: "2026-11-29",
      mood: null,
      tags: ["family", "rain"],
    });
  });

  it.each([
    { body_text: "   " },
    { body_text: "x".repeat(50001) },
    { entry_date: "yesterday" },
    { mood: "Furious" },
    { title: "x".repeat(201) },
  ])("rejects bad input %#", (change) => {
    expect(entrySchema.safeParse({ ...good, ...change }).success).toBe(false);
  });

  it("never accepts an owner from the form", () => {
    expect(entrySchema.parse({ ...good, owner_id: "someone" })).not.toHaveProperty("owner_id");
  });

  it("requires a real id", () => {
    expect(entryId.safeParse("1 or 1=1").success).toBe(false);
  });
});
