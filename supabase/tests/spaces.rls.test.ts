/**
 * Usernames, spaces, invitations and diary privacy against the real project.
 * Creates temporary accounts and spaces, and deletes them afterwards.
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
const spaces: string[] = [];

const uniqueName = () => `t_${randomUUID().replaceAll("-", "").slice(0, 14)}`;

async function person({ named = true } = {}): Promise<Person> {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(url, publishable, options);
  const entry = { id: created.data.user.id, name: named ? uniqueName() : "", client };
  people.push(entry);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  if (named) {
    const result = await client.rpc("set_username", { p_username: entry.name });
    if (result.data !== "ok") throw new Error(`could not set a username: ${result.data}`);
  }
  return entry;
}

async function rpc(who: Person, fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await who.client.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.code} ${error.message}`);
  return data;
}

const pendingFor = async (who: Person, space: string) =>
  (await rpc(who, "list_my_invitations")).find(
    (i: { space_id: string; status: string; direction: string }) =>
      i.space_id === space && i.status === "pending" && i.direction === "received",
  );
const spacesSeenBy = async (who: Person) => (await who.client.from("shared_spaces").select("id, name")).data;
const membership = async (space: string, who: Person) =>
  (await admin.from("shared_space_members").select("role, status, history_from").eq("space_id", space).eq("user_id", who.id).maybeSingle()).data;

describe.skipIf(!applied)("spaces and invitations (live)", () => {
  let owner: Person;
  let guest: Person;
  let outsider: Person;
  let space: string;

  beforeAll(async () => {
    [owner, guest, outsider] = [await person(), await person(), await person()];
    space = await rpc(owner, "create_space", { p_name: "Test space" });
    spaces.push(space);
  });

  afterAll(async () => {
    for (const id of spaces) await admin.from("shared_spaces").delete().eq("id", id);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("outsiders see nothing and cannot invite or search", async () => {
    expect(await spacesSeenBy(outsider)).toEqual([]);
    expect(await rpc(outsider, "send_invitation", { p_space: space, p_username: guest.name })).toBe("not_allowed");
    expect((await rpc(outsider, "find_user", { p_username: guest.name }))[0].status).toBe("not_allowed");
    expect(await rpc(outsider, "list_space_members", { p_space: space })).toEqual([]);
  });

  it("rejection: declining creates no membership and cannot be reversed", async () => {
    expect(await rpc(owner, "send_invitation", { p_space: space, p_username: guest.name })).toBe("ok");
    expect(await rpc(owner, "send_invitation", { p_space: space, p_username: guest.name })).toBe("already_invited");
    const invite = await pendingFor(guest, space);
    expect(invite).toMatchObject({ space_name: "Test space", include_history: false });
    expect(await spacesSeenBy(guest)).toEqual([]);
    // Nobody else can answer it, and an empty answer is refused.
    expect(await rpc(outsider, "respond_invitation", { p_invitation: invite.id, p_accept: true })).toBe("not_found");
    expect(await rpc(owner, "respond_invitation", { p_invitation: invite.id, p_accept: true })).toBe("not_found");
    expect(await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: null })).toBe("invalid_response");

    expect(await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: false })).toBe("ok");
    expect(await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: true })).toBe("not_pending");
    expect(await membership(space, guest)).toBeNull();
    expect(await spacesSeenBy(guest)).toEqual([]);
    const listed = await rpc(guest, "list_my_invitations");
    expect(listed).toMatchObject([{ status: "declined", space_name: null, other_name: null }]);
  });

  it("a withdrawn invitation cannot be accepted", async () => {
    await rpc(owner, "send_invitation", { p_space: space, p_username: guest.name });
    const invite = await pendingFor(guest, space);
    expect(await rpc(guest, "revoke_invitation", { p_invitation: invite.id })).toBe("not_found");
    expect(await rpc(owner, "revoke_invitation", { p_invitation: invite.id })).toBe("ok");
    expect(await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: true })).toBe("not_pending");
    expect(await membership(space, guest)).toBeNull();
  });

  it("acceptance: creates one membership, without earlier history by default", async () => {
    expect(await rpc(owner, "send_invitation", { p_space: space, p_username: guest.name })).toBe("ok");
    const invite = await pendingFor(guest, space);
    expect(await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: true })).toBe("ok");
    expect(await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: true })).toBe("not_pending");
    const row = await membership(space, guest);
    expect(row).toMatchObject({ role: "member", status: "active" });
    expect(row?.history_from).not.toBeNull();
    expect(await spacesSeenBy(guest)).toEqual([{ id: space, name: "Test space" }]);
    expect(await rpc(guest, "list_space_members", { p_space: space })).toMatchObject([
      { username: owner.name, role: "owner", full_history: true },
      { username: guest.name, role: "member", full_history: false },
    ]);
    expect(await rpc(owner, "send_invitation", { p_space: space, p_username: guest.name })).toBe("already_member");
  });

  it("permissions: a member cannot manage the space or write tables directly", async () => {
    expect(await rpc(guest, "send_invitation", { p_space: space, p_username: outsider.name, p_include_history: true })).toBe("not_allowed");
    expect(await rpc(guest, "remove_member", { p_space: space, p_username: owner.name })).toBe("not_allowed");
    const attempts = [
      guest.client.from("shared_spaces").update({ name: "Hijacked" }).eq("id", space).select(),
      guest.client.from("shared_spaces").delete().eq("id", space).select(),
      guest.client.from("shared_space_members").update({ history_from: null }).eq("user_id", guest.id).select(),
      guest.client.from("shared_space_members").insert({ space_id: space, user_id: outsider.id }).select(),
      guest.client.from("invitations").insert({ space_id: space, inviter_id: guest.id, invitee_id: outsider.id }).select(),
      guest.client.from("profiles").update({ username: "renamed_me" }).eq("id", guest.id).select(),
    ];
    for (const attempt of await Promise.all(attempts)) expect(attempt.error?.code).toBe("42501");
    expect((await guest.client.from("profiles").select("id")).data).toEqual([{ id: guest.id }]);
    expect(await membership(space, outsider)).toBeNull();
  });

  it("private diaries stay private, even between members of the same space", async () => {
    const own = await owner.client.from("diary_entries").insert({ body_text: "owner secret" }).select("id").single();
    const theirs = await guest.client.from("diary_entries").insert({ body_text: "guest secret" }).select("id").single();
    expect(own.error).toBeNull();
    expect(theirs.error).toBeNull();
    for (const [reader, target] of [[guest, own.data!.id], [owner, theirs.data!.id], [outsider, own.data!.id]] as const) {
      expect((await reader.client.from("diary_entries").select("*").eq("id", target)).data).toEqual([]);
      expect((await reader.client.from("diary_entries").update({ body_text: "x" }).eq("id", target).select()).data).toEqual([]);
      expect((await reader.client.from("diary_entries").delete().eq("id", target).select()).data).toEqual([]);
    }
    const forged = await guest.client.from("diary_entries").insert({ body_text: "x", owner_id: owner.id });
    expect(forged.error).not.toBeNull();
    expect((await guest.client.from("diary_entries").select("body_text")).data).toEqual([{ body_text: "guest secret" }]);
    expect((await guest.client.from("diaries").select("owner_id")).data).toEqual([{ owner_id: guest.id }]);
    const stored = await admin.from("diary_entries").select("body_text").eq("id", own.data!.id).single();
    expect(stored.data).toEqual({ body_text: "owner secret" });
  });

  it("a removed member loses access at once and needs a new invitation", async () => {
    expect(await rpc(owner, "remove_member", { p_space: space, p_username: guest.name })).toBe("ok");
    expect(await spacesSeenBy(guest)).toEqual([]);
    expect((await guest.client.from("shared_space_members").select("*")).data).toEqual([]);
    expect(await rpc(guest, "list_space_members", { p_space: space })).toEqual([]);
    expect(await rpc(guest, "leave_space", { p_space: space })).toBe("not_found");
    expect(await rpc(guest, "send_invitation", { p_space: space, p_username: outsider.name })).toBe("not_allowed");
    const listed = await rpc(guest, "list_my_invitations");
    expect(listed.every((i: { space_name: string | null }) => i.space_name === null)).toBe(true);
    expect(await membership(space, guest)).toMatchObject({ status: "removed" });
  });

  it("signed-out requests are refused", async () => {
    const anon = createClient(url, publishable, options);
    for (const [fn, args] of [
      ["find_user", { p_username: owner.name }],
      ["set_username", { p_username: "anon_name" }],
      ["create_space", { p_name: "x" }],
      ["list_my_invitations", {}],
    ] as const) {
      expect((await anon.rpc(fn, args)).error).not.toBeNull();
    }
    for (const table of ["shared_spaces", "shared_space_members", "invitations", "diary_entries", "profiles"]) {
      expect((await anon.from(table).select("*")).error).not.toBeNull();
    }
  });

  it("username attempts are limited, also when the name is taken", async () => {
    const newcomer = await person({ named: false });
    const results: string[] = [];
    for (let i = 0; i < 12; i++) results.push(await rpc(newcomer, "set_username", { p_username: owner.name }));
    expect(results.slice(0, 10)).toEqual(Array(10).fill("taken"));
    expect(results.slice(10)).toEqual(["rate_limited", "rate_limited"]);
    expect(await rpc(newcomer, "set_username", { p_username: uniqueName() })).toBe("rate_limited");
  });

  it("simultaneous username requests for one account assign exactly one name", async () => {
    const newcomer = await person({ named: false });
    const wanted = Array.from({ length: 8 }, uniqueName);
    const results = await Promise.all(wanted.map((p_username) => rpc(newcomer, "set_username", { p_username })));
    expect(results.filter((r) => r === "ok")).toHaveLength(1);
    expect(results.every((r) => ["ok", "already_set", "rate_limited"].includes(r))).toBe(true);
    const stored = await admin.from("profiles").select("username").eq("id", newcomer.id).single();
    expect(stored.data?.username).toBe(wanted[results.indexOf("ok")]);
  });

  it("two accounts asking for one name at the same moment: only one gets it", async () => {
    const [a, b] = [await person({ named: false }), await person({ named: false })];
    const name = uniqueName();
    const results = await Promise.all([a, b].map((who) => rpc(who, "set_username", { p_username: name })));
    expect([...results].sort()).toEqual(["ok", "taken"]);
    expect((await admin.from("profiles").select("id").eq("username", name)).data).toHaveLength(1);
  });

  it("simultaneous searches cannot exceed the limit, even asking for a rollback", async () => {
    const searcher = await person();
    spaces.push(await rpc(searcher, "create_space", { p_name: "Search space" }));
    const results = await Promise.all(
      Array.from({ length: 30 }, () =>
        searcher.client.rpc("find_user", { p_username: outsider.name }).setHeader("Prefer", "tx=rollback"),
      ),
    );
    expect(results.filter((r) => r.data?.[0].status === "ok")).toHaveLength(10);
    expect((await rpc(searcher, "find_user", { p_username: outsider.name }))[0].status).toBe("rate_limited");
  });

  // Last: it removes the creator's account.
  it("deleting the creator leaves the space read-only and promotes nobody", async () => {
    await rpc(owner, "send_invitation", { p_space: space, p_username: guest.name });
    const invite = await pendingFor(guest, space);
    await rpc(guest, "respond_invitation", { p_invitation: invite.id, p_accept: true });
    const deleted = await admin.auth.admin.deleteUser(owner.id);
    expect(deleted.error).toBeNull();
    const row = await admin.from("shared_spaces").select("owner_id, status").eq("id", space).single();
    expect(row.data).toEqual({ owner_id: null, status: "closing" });
    expect(await membership(space, guest)).toMatchObject({ role: "member", status: "active" });
    expect(await spacesSeenBy(guest)).toHaveLength(1);
    expect(await rpc(guest, "send_invitation", { p_space: space, p_username: outsider.name })).toBe("not_allowed");
  });
});
