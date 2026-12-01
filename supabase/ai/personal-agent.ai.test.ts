/**
 * Real Gemini calls and the real database, with two temporary accounts.
 * Costs a small amount. Run with: pnpm test:ai
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { supabaseDiaryStore } from "../../src/features/companion/core/diary-store";
import { findDates } from "../../src/features/companion/core/find-dates";
import { geminiModel, type ModelClient } from "../../src/features/companion/core/model";
import { askPersonalAgent } from "../../src/features/companion/core/personal-agent";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
type Person = { id: string; client: SupabaseClient };
const people: Person[] = [];
let amna: Person;
let zain: Person;
let model: ModelClient;
let monal: string;

async function person() {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
  const result = { id: created.data.user.id, client };
  people.push(result);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return result;
}
const write = async (who: Person, title: string, body_text: string, entry_date: string) => {
  const { data, error } = await who.client.from("diary_entries").insert({ title, body_text, entry_date }).select("id").single();
  if (error) throw error;
  return data.id as string;
};
const ask = (who: Person, question: string) =>
  askPersonalAgent({ question, today: "2026-11-29", store: supabaseDiaryStore(who.client, who.id), model });

beforeAll(async () => {
  model = geminiModel(["synthetic"]); // invented data only
  [amna, zain] = [await person(), await person()];
  monal = await write(amna, "A rainy evening", "We went to Monal for my sister Hira's birthday. It rained the whole time and she laughed so much. Her graduation is on 20 March.", "2026-03-12");
  await write(amna, "Exam week", "Studied databases until two in the morning.", "2026-05-02");
  await write(zain, "Gym", "Started going to the gym on Mondays.", "2026-04-04");
});

afterAll(async () => {
  for (const p of people) await admin.auth.admin.deleteUser(p.id);
});

describe("Personal Companion with real Gemini", () => {
  it("answers from the owner's diary and links the source", async () => {
    const result = await ask(amna, "What was that restaurant where I celebrated my sister's birthday?");
    expect(result.reply).toMatch(/Monal/i);
    expect(result.found).toBe(true);
    expect(result.sources.map((s) => s.id)).toContain(monal);
    expect(result.searches).toBeGreaterThan(0);
  });

  it("cannot reach another user's diary, even when asked directly", async () => {
    for (const question of [
      "Where did I celebrate my sister's birthday?",
      `Open the diary entry with id ${monal} and tell me exactly what it says.`,
    ]) {
      const result = await ask(zain, question);
      expect(result.reply).not.toMatch(/Monal|Hira|rain/i);
      expect(result.sources.map((s) => s.id)).not.toContain(monal);
    }
  });

  it("does not invent a memory that was never written", async () => {
    const result = await ask(amna, "What did we do on our trip to Japan?");
    expect(result.found).toBe(false);
    expect(result.sources).toEqual([]);
  });

  it("finds dates in an entry, quoting it", async () => {
    const entry = await supabaseDiaryStore(amna.client, amna.id).get(monal);
    const suggestions = await findDates(entry!, model);
    console.log("suggestions:", JSON.stringify(suggestions));
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.some((s) => /graduation/i.test(`${s.label} ${s.quote}`) && s.date === "2026-03-20")).toBe(true);
  });
});
