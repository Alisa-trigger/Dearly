/**
 * "Try Dearly AI" against the real project, once its migration is applied: the usage counter
 * and that one account cannot reach another's diary or shared pages. Temporary accounts only.
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import appliedMigrations from "../applied-migrations.json";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const applied = appliedMigrations.includes("20261208000000_demo_limits.sql");

type Person = { id: string; client: SupabaseClient };
const people: Person[] = [];

async function person(): Promise<Person> {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const entry = { id: created.data.user.id, client: createClient(url, key, options) };
  people.push(entry);
  await entry.client.auth.signInWithPassword({ email, password });
  await entry.client.rpc("set_username", { p_username: `t_${randomUUID().replaceAll("-", "").slice(0, 14)}` });
  return entry;
}
const claim = async (p: Person) => (await p.client.rpc("claim_demo_question")).data;

describe.skipIf(!applied)("Try Dearly AI (live)", () => {
  let a: Person, b: Person, space: string;

  beforeAll(async () => {
    a = await person();
    b = await person();
    const written = await b.client.from("diary_entries").insert({ title: "Canary", body_text: "CANARY-PRIVATE-B", entry_date: "2026-11-01" });
    if (written.error) throw written.error;
    space = (await b.client.rpc("create_space", { p_name: "Only B" })).data as string;
  }, 60000);
  afterAll(async () => {
    if (space) await admin.from("shared_spaces").delete().eq("id", space);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("keeps one account out of another's diary and shared space", async () => {
    expect((await a.client.from("diary_entries").select("body_text")).data).toEqual([]);
    expect((await a.client.from("diary_entries").select("body_text").eq("owner_id", b.id)).data).toEqual([]);
    const memories = await a.client.rpc("list_shared_memories", { p_space: space, p_from: null, p_to: null });
    expect(memories.data ?? []).toEqual([]);
    expect((await a.client.from("shared_spaces").select("id").eq("id", space)).data).toEqual([]);
  });

  it("counts each account separately and stops at six a minute", async () => {
    const mine = [];
    for (let i = 0; i < 7; i++) mine.push(await claim(a));
    // Others may be using the demo at the same time, which would show as "busy".
    expect(mine).toEqual(["ok", "ok", "ok", "ok", "ok", "ok", "user_minute"]);
    expect(["ok", "busy"]).toContain(await claim(b));
  }, 60000);

  it("cannot be read or reset by anyone, and refuses signed-out callers", async () => {
    expect((await a.client.from("demo_usage").select("*")).error).not.toBeNull();
    expect((await a.client.from("demo_usage").delete().neq("id", 0)).error).not.toBeNull();
    expect((await b.client.from("demo_usage").insert({ user_id: a.id })).error).not.toBeNull();
    expect((await createClient(url, key, options).rpc("claim_demo_question")).error).not.toBeNull();
  });
});
