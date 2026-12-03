/** The shared agent opens the shared cards for a question about supporting someone. Sample data only. */
import { config } from "dotenv";
import { describe, expect, it } from "vitest";
import { fictionalSampleModel } from "../../src/features/companion/core/model";
import { askSample } from "../../src/features/demo/ask";
import { demoQuestion } from "../../src/features/demo/questions";

config({ path: ".env.local", quiet: true });

describe("shared cards, real model", () => {
  it.each([1, 2, 3, 4, 5])("uses a card for s-quiet, run %i", async () => {
    await new Promise((done) => setTimeout(done, 12_000)); // the free tier allows few calls a minute
    const answer = await askSample(demoQuestion("s-quiet")!, fictionalSampleModel());
    expect(answer.cards.map((card) => card.id)).toContain("sample-c02");
  });
});
