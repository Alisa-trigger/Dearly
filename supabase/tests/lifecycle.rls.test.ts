/**
 * Account deletion and shared-space deletion against the real project, once the lifecycle
 * migration is applied. Temporary accounts only; anything left is removed afterwards.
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
const applied = appliedMigrations.includes("20261204000000_account_and_space_lifecycle.sql");

type Person = { id: string; name: string; client: SupabaseClient };
const people: Person[] = [];
const spaces: string[] = [];

async function person(): Promise<Person> {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const entry = { id: created.data.user.id, name: `t_${randomUUID().replaceAll("-", "").slice(0, 14)}`, client: createClient(url, key, options) };
  people.push(entry);
  await entry.client.auth.signInWithPassword({ email, password });
  await entry.client.rpc("set_username", { p_username: entry.name });
  return entry;
}
async function sharedSpace(owner: Person, other?: Person): Promise<string> {
  const id = (await owner.client.rpc("create_space", { p_name: `Life ${randomUUID().slice(0, 6)}` })).data as string;
  spaces.push(id);
  if (other) {
    await owner.client.rpc("send_invitation", { p_space: id, p_username: other.name });
    const invite = (await other.client.rpc("list_my_invitations")).data[0];
    await other.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });
  }
  return id;
}
const exists = async (table: string, column: string, id: string) => ((await admin.from(table).select(column).eq(column, id)).data ?? []).length > 0;
const userExists = async (id: string) => !(await admin.auth.admin.getUserById(id)).error;

describe.skipIf(!applied)("Account and space deletion (live)", () => {
  afterAll(async () => {
    for (const s of spaces) await admin.from("shared_spaces").delete().eq("id", s);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("refuses a bad choice and signed-out callers", async () => {
    const a = await person();
    expect((await a.client.rpc("delete_my_account", { p_choice: "maybe" })).data).toBe("invalid");
    expect(await userExists(a.id)).toBe(true);
    expect((await createClient(url, key, options).rpc("delete_my_account", { p_choice: "delete" })).error).not.toBeNull();
    expect((await createClient(url, key, options).rpc("account_deletion_preview")).error).not.toBeNull();
  }, 60000);

  it("previews, then deletes only the caller's own account and private data", async () => {
    const [a, b] = [await person(), await person()];
    const space = await sharedSpace(a, b);
    await a.client.from("diary_entries").insert({ title: "Mine", body_text: "Private" });
    await b.client.from("diary_entries").insert({ title: "Theirs", body_text: "Also private" });
    const preview = (await a.client.rpc("account_deletion_preview")).data;
    expect(preview.diary_entries).toBe(1);
    expect(preview.spaces_closed).toHaveLength(1);
    expect((await a.client.rpc("delete_my_account", { p_choice: "keep" })).data).toBe("ok");
    expect(await userExists(a.id)).toBe(false);
    expect(await exists("diary_entries", "owner_id", a.id)).toBe(false);
    expect(await userExists(b.id)).toBe(true);
    expect(await exists("diary_entries", "owner_id", b.id)).toBe(true);
    // The space stays, read-only and ownerless, and Bob can take it over.
    const left = (await admin.from("shared_spaces").select("owner_id, status").eq("id", space).single()).data;
    expect(left).toEqual({ owner_id: null, status: "closing" });
    expect((await b.client.rpc("claim_closed_space", { p_space: space })).data).toBe("ok");
    expect((await b.client.rpc("claim_closed_space", { p_space: space })).data).toBe("not_available");
  }, 90000);

  it("deletes a space that has no other member, and writes an audit row without names", async () => {
    const a = await person();
    const space = await sharedSpace(a);
    expect((await a.client.rpc("delete_my_account", { p_choice: "delete" })).data).toBe("ok");
    expect(await exists("shared_spaces", "id", space)).toBe(false);
    const hash = (await import("node:crypto")).createHash("sha256").update(a.id).digest("hex");
    const audit = (await admin.from("deletion_audit").select("*").eq("subject", hash)).data ?? [];
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit)).not.toContain(a.id);
    expect(JSON.stringify(audit)).not.toContain(a.name);
    // The audit table is closed to ordinary callers.
    const b = await person();
    expect((await b.client.from("deletion_audit").select("*")).data ?? []).toEqual([]);
  }, 90000);

  it("runs space deletion: owner only, a week's wait, exact name", async () => {
    const [a, b, c] = [await person(), await person(), await person()];
    const space = await sharedSpace(a, b);
    const name = (await admin.from("shared_spaces").select("name").eq("id", space).single()).data!.name as string;
    expect((await b.client.rpc("request_space_deletion", { p_space: space })).data).toBeNull();
    expect((await c.client.rpc("request_space_deletion", { p_space: space })).data).toBeNull();
    expect((await a.client.rpc("finish_space_deletion", { p_space: space, p_name: name })).data).toBe("not_requested");
    expect((await a.client.rpc("request_space_deletion", { p_space: space })).data).toBeTruthy();
    expect((await admin.from("shared_spaces").select("status").eq("id", space).single()).data!.status).toBe("closing");
    expect((await a.client.rpc("finish_space_deletion", { p_space: space, p_name: name })).data).toBe("too_early");
    expect((await b.client.rpc("cancel_space_deletion", { p_space: space })).data).toBe("not_found");
    expect((await a.client.rpc("cancel_space_deletion", { p_space: space })).data).toBe("ok");
    expect((await admin.from("shared_spaces").select("status").eq("id", space).single()).data!.status).toBe("active");
    await a.client.rpc("request_space_deletion", { p_space: space });
    await admin.from("shared_spaces").update({ deletion_requested_at: new Date(Date.now() - 8 * 86_400_000).toISOString() }).eq("id", space);
    expect((await b.client.rpc("finish_space_deletion", { p_space: space, p_name: name })).data).toBe("not_found");
    expect((await a.client.rpc("finish_space_deletion", { p_space: space, p_name: "wrong" })).data).toBe("wrong_name");
    expect((await a.client.rpc("finish_space_deletion", { p_space: space, p_name: name })).data).toBe("ok");
    expect(await exists("shared_spaces", "id", space)).toBe(false);
    expect(await userExists(b.id)).toBe(true);
  }, 120000);

  it("lets only one of ten simultaneous deletions succeed", async () => {
    const a = await person();
    const results = await Promise.all(Array.from({ length: 10 }, () => a.client.rpc("delete_my_account", { p_choice: "delete" })));
    const outcomes = results.map((r) => r.data ?? "error");
    expect(outcomes.filter((o) => o === "ok")).toHaveLength(1);
    expect(await userExists(a.id)).toBe(false);
  }, 90000);
});
