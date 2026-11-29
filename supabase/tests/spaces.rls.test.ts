/**
 * Spaces and invitations against the real project. Skipped until the migration
 * has been applied. Includes the simultaneous-request check that a local
 * single-connection database cannot do.
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const applied = !(await admin.from("shared_spaces").select("id").limit(1)).error;

type Person = { id: string; name: string; client: SupabaseClient };
const people: Person[] = [];
let space: string;

async function person() {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(url, publishable, options);
  const entry = { id: created.data.user.id, name: `t_${randomUUID().slice(0, 12).replaceAll("-", "")}`, client };
  people.push(entry);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  const named = await client.rpc("set_username", { p_username: entry.name });
  if (named.data !== "ok") throw new Error("could not set a username");
  return entry;
}

describe.skipIf(!applied)("spaces and invitations (live)", () => {
  let owner: Person;
  let guest: Person;
  let outsider: Person;

  beforeAll(async () => {
    [owner, guest, outsider] = [await person(), await person(), await person()];
    const created = await owner.client.rpc("create_space", { p_name: "Test space" });
    if (created.error) throw created.error;
    space = created.data;
  });

  afterAll(async () => {
    if (space) await admin.from("shared_spaces").delete().eq("id", space);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("outsiders see nothing and cannot invite or search", async () => {
    expect((await outsider.client.from("shared_spaces").select("*")).data).toEqual([]);
    expect((await outsider.client.rpc("send_invitation", { p_space: space, p_username: guest.name })).data).toBe("not_allowed");
    expect((await outsider.client.rpc("find_user", { p_username: guest.name })).data?.[0].status).toBe("not_allowed");
  });

  it("invitation, acceptance and removal", async () => {
    expect((await owner.client.rpc("send_invitation", { p_space: space, p_username: guest.name })).data).toBe("ok");
    expect((await guest.client.from("shared_spaces").select("*")).data).toEqual([]);
    const [invite] = (await guest.client.rpc("list_my_invitations")).data;
    expect(invite).toMatchObject({ space_name: "Test space", include_history: false, status: "pending" });
    expect((await guest.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true })).data).toBe("ok");
    expect((await guest.client.from("shared_spaces").select("name")).data).toEqual([{ name: "Test space" }]);
    expect((await owner.client.rpc("remove_member", { p_space: space, p_username: guest.name })).data).toBe("ok");
    expect((await guest.client.from("shared_spaces").select("*")).data).toEqual([]);
    expect((await guest.client.rpc("list_my_invitations")).data[0].space_name).toBeNull();
  });

  it("signed-out requests are refused", async () => {
    const anon = createClient(url, publishable, options);
    expect((await anon.rpc("find_user", { p_username: owner.name })).error).not.toBeNull();
    expect((await anon.from("invitations").select("*")).error).not.toBeNull();
  });

  it("simultaneous searches cannot exceed the limit, even asking for a rollback", async () => {
    const results = await Promise.all(
      Array.from({ length: 30 }, () =>
        owner.client.rpc("find_user", { p_username: outsider.name }).setHeader("Prefer", "tx=rollback"),
      ),
    );
    const found = results.filter((r) => r.data?.[0].status === "ok");
    expect(found.length).toBeLessThanOrEqual(10);
  });

  it("an empty answer does not join; simultaneous username requests assign one name", async () => {
    await owner.client.rpc("send_invitation", { p_space: space, p_username: outsider.name });
    const [invite] = (await outsider.client.rpc("list_my_invitations")).data;
    const empty = await outsider.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: null });
    expect(empty.data).toBe("invalid_response");
    expect((await outsider.client.from("shared_spaces").select("*")).data).toEqual([]);

    const email = `rls-test-${randomUUID()}@example.com`;
    const password = `${randomUUID()}Aa1!`;
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    const client = createClient(url, publishable, options);
    people.push({ id: created.data.user!.id, name: "", client });
    await client.auth.signInWithPassword({ email, password });
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) => client.rpc("set_username", { p_username: `c${i}_${randomUUID().slice(0, 8)}` })),
    );
    expect(results.filter((r) => r.data === "ok")).toHaveLength(1);
  });

  it("deleting the creator leaves the space read-only", async () => {
    await admin.auth.admin.deleteUser(owner.id);
    const row = await admin.from("shared_spaces").select("owner_id, status").eq("id", space).single();
    expect(row.data).toEqual({ owner_id: null, status: "closing" });
  });
});

