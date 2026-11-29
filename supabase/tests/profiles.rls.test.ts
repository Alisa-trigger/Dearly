/**
 * Row Level Security tests against the real development project.
 * Creates two disposable users and deletes them afterwards.
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}; RLS tests cannot run.`);
  return value;
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
let admin: SupabaseClient;
let anon: SupabaseClient;
const users: { id: string; client: SupabaseClient }[] = [];

async function createUser(name: string) {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (created.error) throw created.error;

  const client = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), options);
  users.push({ id: created.data.user.id, client });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
}

beforeAll(async () => {
  admin = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), options);
  anon = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), options);
  await createUser("RLS User A");
  await createUser("RLS User B");
});

afterAll(async () => {
  for (const user of users) await admin.auth.admin.deleteUser(user.id);
});

describe("profiles and preferences RLS", () => {
  it("creates a profile and preferences on signup", async () => {
    const [a] = users;
    const profile = await a.client.from("profiles").select("id, display_name");
    expect(profile.error).toBeNull();
    expect(profile.data).toEqual([{ id: a.id, display_name: "RLS User A" }]);

    const preferences = await a.client.from("user_preferences").select("user_id");
    expect(preferences.data).toEqual([{ user_id: a.id }]);
  });

  it("hides another user's rows", async () => {
    const [a, b] = users;
    for (const [table, column] of [["profiles", "id"], ["user_preferences", "user_id"]]) {
      const result = await b.client.from(table).select("*").eq(column, a.id);
      expect(result.error).toBeNull();
      expect(result.data).toEqual([]);
    }
  });

  it("blocks updating another user's profile", async () => {
    const [a, b] = users;
    await b.client.from("profiles").update({ display_name: "Changed by B" }).eq("id", a.id);
    const check = await admin.from("profiles").select("display_name").eq("id", a.id).single();
    expect(check.data?.display_name).toBe("RLS User A");
  });

  it("lets a user update their own name but not their id", async () => {
    const [a] = users;
    const own = await a.client.from("profiles").update({ display_name: "A renamed" }).eq("id", a.id).select();
    expect(own.data).toHaveLength(1);
    const forged = await a.client.from("profiles").update({ id: randomUUID() }).eq("id", a.id);
    expect(forged.error).not.toBeNull();
  });

  it("blocks client insert and delete", async () => {
    const [a] = users;
    const inserted = await a.client.from("profiles").insert({ id: randomUUID(), display_name: "x" });
    expect(inserted.error).not.toBeNull();
    const deleted = await a.client.from("profiles").delete().eq("id", a.id);
    expect(deleted.error).not.toBeNull();
  });

  it("gives signed-out visitors nothing", async () => {
    const result = await anon.from("profiles").select("*");
    expect(result.data ?? []).toEqual([]);
    expect(result.error).not.toBeNull();
  });
});
