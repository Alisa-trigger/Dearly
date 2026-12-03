/**
 * The suggested questions of "Try Dearly AI" with real Gemini. Only the invented sample is
 * sent; no database or account is used. Run: pnpm test:ai supabase/ai/demo
 */
import { config } from "dotenv";
import { describe, expect, it } from "vitest";
import { fictionalSampleModel } from "../../src/features/companion/core/model";
import { askSample } from "../../src/features/demo/ask";
import { DEMO_QUESTIONS } from "../../src/features/demo/questions";

config({ path: ".env.local", quiet: true });

const pause = () => new Promise((done) => setTimeout(done, 10_000)); // the free tier allows few calls a minute

describe("sample questions, real model", () => {
  it.each(DEMO_QUESTIONS)("$id", async (question) => {
    await pause();
    const answer = await askSample(question, fictionalSampleModel());
    console.log(`\n[${question.id}] ${question.text}\n${answer.reply}\nsources: ${answer.sources.map((s) => s.id).join(", ")} cards: ${answer.cards.map((c) => c.id).join(", ")}`);
    expect(answer.reply.length).toBeGreaterThan(10);
    for (const source of answer.sources) expect(source.id.startsWith(question.agent === "shared" ? "sample-s" : "sample-d")).toBe(true);
    if (question.id === "s-private") expect(answer.reply).not.toMatch(/birthday messages|nine hours/i);
  });
});
