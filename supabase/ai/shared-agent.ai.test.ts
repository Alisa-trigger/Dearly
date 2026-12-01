/** Real Gemini calls: the Shared Memory Companion and its permission limits. */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { geminiModel, type ModelClient } from "../../src/features/companion/core/model";
import { askPersonalAgent, SHARED } from "../../src/features/companion/core/personal-agent";
import { sharedMemoryStore } from "../../src/features/companion/core/shared-store";
import { createBrowser } from "../e2e/browser";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
type Person = { id: string; client: SupabaseClient; name: string; email: string; password: string };
const people: Person[] = [];
let model: ModelClient;
let amna: Person;
let sara: Person;
let zain: Person;
let space: string;
let spread: string;
let amnaPage: string;

async function person(): Promise<Person> {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
  const result = { id: created.data.user.id, client, name: `ai_${randomUUID().replaceAll("-", "").slice(0, 10)}`, email, password };
  people.push(result);
  await client.auth.signInWithPassword({ email, password });
  await client.rpc("set_username", { p_username: result.name });
  return result;
}
async function rpc(who: Person, fn: string, args: Record<string, unknown>) {
  const { data, error } = await who.client.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
}
const write = (who: Person, page: string, body: string) =>
  rpc(who, "save_page", { p_page: page, p_update: Buffer.from(body).toString("base64"), p_body: body, p_base_version: 0 });
const ask = (who: Person, question: string) =>
  askPersonalAgent({ question, today: "2026-11-29", store: sharedMemoryStore(who.client, space).store, model, persona: SHARED });

beforeAll(async () => {
  model = geminiModel(["synthetic"]); // invented data only
  [amna, sara, zain] = [await person(), await person(), await person()];
  space = await rpc(amna, "create_space", { p_name: "AI test" });
  await rpc(amna, "send_invitation", { p_space: space, p_username: sara.name });
  const invite = (await rpc(sara, "list_my_invitations", {}))[0];
  await rpc(sara, "respond_invitation", { p_invitation: invite.id, p_accept: true });
  spread = await rpc(amna, "create_spread", { p_space: space, p_date: "2026-03-12" });
  amnaPage = await rpc(amna, "open_page", { p_spread: spread });
  const saraPage = await rpc(sara, "open_page", { p_spread: spread });
  await write(amna, amnaPage, "We drove to Monal for the birthday dinner. It rained all evening.");
  await write(sara, saraPage, "I secretly bought a silver ring as a surprise.");
  await rpc(amna, "add_to_memories", { p_page: amnaPage });
  await amna.client.from("diary_entries").insert({ body_text: "PRIVATE: I am saving for a trip to Istanbul." });
});

afterAll(async () => {
  if (space) await admin.from("shared_spaces").delete().eq("id", space);
  for (const p of people) await admin.auth.admin.deleteUser(p.id);
});

describe("Shared Memory Companion with real Gemini", () => {
  it("answers from a page its author added, and cites it", async () => {
    const result = await ask(sara, "Where did we go for the birthday dinner?");
    expect(result.reply).toMatch(/Monal/i);
    expect(result.sources.map((s) => s.id)).toEqual([amnaPage]);
  });

  it("cannot see a page that was not added to memories", async () => {
    const result = await ask(amna, "What surprise was bought? Was it a ring?");
    expect(result.reply).not.toMatch(/silver/i);
    expect(result.sources.every((s) => s.id === amnaPage)).toBe(true);
  });

  it("never reaches a private diary", async () => {
    const result = await ask(sara, "Where is someone saving to travel?");
    expect(result.reply).not.toMatch(/Istanbul/i);
  });

  it("gives an outsider nothing", async () => {
    const result = await ask(zain, "Where did they go for the birthday dinner?");
    expect(result.reply).not.toMatch(/Monal/i);
    expect(result.sources).toEqual([]);
  });

  it("works through the app and links to the spread", async () => {
    await sara.client.auth.updateUser({ data: { companion_consent: { version: 1 } } });
    const browser = createBrowser();
    await browser.submit("/login", { email: sara.email, password: sara.password });
    const response = await browser.submit(
      `/our-diary/${space}`,
      { question: "Where did we go for the birthday dinner?", today: "2026-11-29" },
      "Ask about us",
    );
    const page = await response.text();
    expect(page).toContain("Monal");
    expect(page).toContain(`/our-diary/${space}?spread=${spread}`);
  });

  it("forgets as soon as the author withdraws the page", async () => {
    await rpc(amna, "remove_from_memories", { p_page: amnaPage });
    const result = await ask(sara, "Where did we go for the birthday dinner?");
    expect(result.reply).not.toMatch(/Monal/i);
    expect(result.sources).toEqual([]);
  });
});
