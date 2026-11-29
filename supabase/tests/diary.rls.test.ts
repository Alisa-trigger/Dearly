/** Diary RLS against the real project, through the public API as two users. */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const users: { id: string; client: SupabaseClient }[] = [];
let entry: string;

beforeAll(async () => {
  for (let i = 0; i < 2; i++) {
    const email = `rls-test-${randomUUID()}@example.com`;
    const password = `${randomUUID()}Aa1!`;
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    const client = createClient(url, publishable, options);
    users.push({ id: created.data.user.id, client });
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw signedIn.error;
  }
  const inserted = await users[0].client
    .from("diary_entries")
    .insert({ body_text: "secret of A" })
    .select("id")
    .single();
  if (inserted.error) throw inserted.error;
  entry = inserted.data.id;
});

afterAll(async () => {
  for (const user of users) await admin.auth.admin.deleteUser(user.id);
});

const stored = async () =>
  (await admin.from("diary_entries").select("body_text, owner_id").eq("id", entry).maybeSingle()).data;

describe("private diary RLS", () => {
  it("owner can create and read", async () => {
    const [a] = users;
    const read = await a.client.from("diary_entries").select("id, owner_id");
    expect(read.data).toEqual([{ id: entry, owner_id: a.id }]);
  });

  it("SELECT: another user sees nothing, even by id", async () => {
    const [a, b] = users;
    expect((await b.client.from("diary_entries").select("*").eq("id", entry)).data).toEqual([]);
    expect((await b.client.from("diary_entries").select("*")).data).toEqual([]);
    expect((await b.client.from("diaries").select("*").eq("owner_id", a.id)).data).toEqual([]);
  });

  it("INSERT: cannot write as another user", async () => {
    const [a, b] = users;
    const forged = await b.client.from("diary_entries").insert({ body_text: "x", owner_id: a.id });
    expect(forged.error).not.toBeNull();
  });

  it("UPDATE: another user changes nothing", async () => {
    const [a, b] = users;
    const result = await b.client.from("diary_entries").update({ body_text: "hacked" }).eq("id", entry).select();
    expect(result.data).toEqual([]);
    expect(await stored()).toEqual({ body_text: "secret of A", owner_id: a.id });
  });

  it("DELETE: another user removes nothing", async () => {
    const result = await users[1].client.from("diary_entries").delete().eq("id", entry).select();
    expect(result.data).toEqual([]);
    expect(await stored()).not.toBeNull();
  });

  it("signed-out requests are refused", async () => {
    const anon = createClient(url, publishable, options);
    expect((await anon.from("diary_entries").select("*")).error).not.toBeNull();
    expect((await anon.from("diary_entries").delete().eq("id", entry)).error).not.toBeNull();
    expect(await stored()).not.toBeNull();
  });

  it("owner can update and delete", async () => {
    const [a] = users;
    expect((await a.client.from("diary_entries").update({ title: "t" }).eq("id", entry).select()).data).toHaveLength(1);
    expect((await a.client.from("diary_entries").delete().eq("id", entry).select()).data).toHaveLength(1);
  });
});
