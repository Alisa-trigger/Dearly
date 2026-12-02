import { describe, expect, it } from "vitest";
import type { ModelClient } from "./model";
import { MAX_WRITING_CHARS, suggestWriting } from "./writing";

// A stand-in that records what would be sent. It is used only to test the rules around the model.
function stand(reply: unknown) {
  const sent: string[] = [];
  const model: ModelClient = {
    generate: () => Promise.reject(new Error("not used")),
    json: async ({ text }) => (sent.push(text), reply),
  };
  return { model, sent };
}

describe("writing help", () => {
  it("sends only the given text and returns the rewording", async () => {
    const { model, sent } = stand({ text: " Better words. " });
    expect(await suggestWriting("polish", "bettr words", model)).toEqual({ task: "polish", text: "Better words." });
    expect(sent).toEqual(["bettr words"]);
  });

  it("drafts a letter from notes, and refuses to draft from nothing", async () => {
    const { model, sent } = stand({ text: " Dear Sara, the lake was lovely.\n\nLove, Amna " });
    expect(await suggestWriting("draft", "lake trip, tell Sara it was lovely", model)).toEqual({ task: "draft", text: "Dear Sara, the lake was lovely.\n\nLove, Amna" });
    expect(sent).toEqual(["lake trip, tell Sara it was lovely"]);
    await expect(suggestWriting("draft", "  ", stand({ text: "x" }).model)).rejects.toThrow("writing_empty");
  });

  it("gives at most three questions, also for an empty page", async () => {
    const { model } = stand({ questions: ["a?", "b?", "c?", "d?"] });
    expect(await suggestWriting("questions", "", model)).toEqual({ task: "questions", questions: ["a?", "b?", "c?"] });
  });

  it("sends nothing when there is nothing to polish or the text is too long", async () => {
    const { model, sent } = stand({ text: "x" });
    await expect(suggestWriting("polish", "   ", model)).rejects.toThrow("writing_empty");
    await expect(suggestWriting("polish", "x".repeat(MAX_WRITING_CHARS + 1), model)).rejects.toThrow("writing_too_long");
    expect(sent).toEqual([]);
  });

  it.each([{}, { text: "" }, { questions: [] }, "text", null])("refuses a malformed reply %#", async (reply) => {
    await expect(suggestWriting("polish", "words", stand(reply).model)).rejects.toThrow("ai_bad_response");
  });
});
