/**
 * Usernames, spaces and invitations on an in-process Postgres with a stand-in for
 * Supabase auth. Simultaneous requests cannot be simulated here (one connection).
 */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAND_IN } from "./stand-in";

const id = (n: string) => `00000000-0000-4000-8000-00000000000${n}`;
const [AMNA, SARA, ZAIN, HIRA] = ["a", "b", "c", "d"].map(id);
const db = new PGlite();

async function as(user: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`reset role; select set_config('test.uid', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
  try {
    return await db.query<Record<string, unknown>>(sql, params);
  } finally {
    await db.exec("reset role;");
  }
}
const call = async (user: string, sql: string, params: unknown[] = []) =>
  (await as(user, `select ${sql} as result`, params)).rows[0].result;
const members = async (space: string) =>
  (await db.query("select user_id, status, history_from from public.shared_space_members where space_id = $1 order by user_id", [space])).rows as {
    user_id: string; status: string; history_from: Date | null;
  }[];
const invitationFor = async (user: string, space: string) =>
  (await as(user, "select id from public.list_my_invitations() where space_id = $1 and status = 'pending' and direction = 'received'", [space]))
    .rows[0]?.id as string;

let space: string;

beforeAll(async () => {
  await db.exec(STAND_IN);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  for (const user of [AMNA, SARA, ZAIN, HIRA]) await db.query("insert into auth.users (id) values ($1)", [user]);
}, 120000);

afterAll(() => db.close());

describe("usernames", () => {
  it("INV-T1: validates, normalises, keeps unique and sets once", async () => {
    expect(await call(AMNA, "public.set_username(' Amna ')")).toBe("ok");
    expect(await call(SARA, "public.set_username('AMNA')")).toBe("taken");
    for (const bad of ["ab", "1abc", "has space", "x".repeat(21), "admin"]) {
      expect(await call(SARA, "public.set_username($1)", [bad])).toBe("invalid");
    }
    expect(await call(SARA, "public.set_username('sara_k')")).toBe("ok");
    expect(await call(ZAIN, "public.set_username('zain')")).toBe("ok");
    expect(await call(AMNA, "public.set_username('other')")).toBe("already_set");
    await expect(as(AMNA, "update public.profiles set username = 'hacked'")).rejects.toThrow(/permission denied/);
  });

  it("INV-T2: only a space creator may search, and nothing else is exposed", async () => {
    const before = await as(AMNA, "select status, username from public.find_user('sara_k')");
    expect(before.rows).toEqual([{ status: "not_allowed", username: null }]);
    await expect(call(HIRA, "public.set_username('x')")).resolves.toBe("invalid");
    expect((await as(AMNA, "select * from public.profiles")).rows).toHaveLength(1);
  });

  it("INV-T3: signed-out callers can do nothing", async () => {
    for (const sql of [
      "select * from public.find_user('amna')",
      "select public.set_username('anon_user')",
      "select public.create_space('x')",
      "select * from public.list_my_invitations()",
      "select * from public.invitations",
      "select * from public.shared_spaces",
    ]) {
      await expect(as(null, sql)).rejects.toThrow(/permission denied/);
    }
  });
});

describe("spaces and invitations", () => {
  it("requires a username to create a space, and makes the creator owner", async () => {
    await expect(call(HIRA, "public.create_space('x')")).rejects.toThrow(/username required/);
    space = (await call(AMNA, "public.create_space('Me and Sara')")) as string;
    expect(await members(space)).toEqual([{ user_id: AMNA, status: "active", history_from: null }]);
  });

  it("INV-T4 and T5: only the creator invites; no self or duplicate invitations", async () => {
    expect(await call(SARA, "public.send_invitation($1, 'zain')", [space])).toBe("not_allowed");
    expect(await call(AMNA, "public.send_invitation($1, 'amna')", [space])).toBe("self");
    expect(await call(AMNA, "public.send_invitation($1, 'nobody')", [space])).toBe("not_found");
    expect(await call(AMNA, "public.send_invitation($1, 'sara_k')", [space])).toBe("ok");
    expect(await call(AMNA, "public.send_invitation($1, 'sara_k', true)", [space])).toBe("already_invited");
  });

  it("INV-T6: before acceptance the invitee sees the invitation and nothing else", async () => {
    expect((await as(SARA, "select * from public.shared_spaces")).rows).toEqual([]);
    expect((await as(SARA, "select * from public.shared_space_members")).rows).toEqual([]);
    expect((await as(SARA, "select * from public.list_space_members($1)", [space])).rows).toEqual([]);
    const pending = await as(SARA, "select space_name, other_username, include_history, status, direction from public.list_my_invitations()");
    expect(pending.rows).toEqual([
      { space_name: "Me and Sara", other_username: "amna", include_history: false, status: "pending", direction: "received" },
    ]);
  });

  it("INV-T7, T10 and T11: only the invitee answers; outsiders see nothing; no direct writes", async () => {
    const invite = await invitationFor(SARA, space);
    expect(await call(ZAIN, "public.respond_invitation($1, true)", [invite])).toBe("not_found");
    expect(await call(AMNA, "public.respond_invitation($1, true)", [invite])).toBe("not_found");
    expect((await as(ZAIN, "select * from public.invitations")).rows).toEqual([]);
    for (const sql of [
      "update public.invitations set status = 'accepted'",
      "update public.invitations set include_history = true",
      "insert into public.shared_space_members (space_id, user_id) values (gen_random_uuid(), auth.uid())",
      "update public.shared_space_members set history_from = null",
      "delete from public.shared_spaces",
      "select * from private.rate_events",
    ]) {
      await expect(as(SARA, sql)).rejects.toThrow(/permission denied/);
    }
  });

  it("INV-T8 and HIS-T1: acceptance creates one membership, without earlier history by default", async () => {
    const invite = await invitationFor(SARA, space);
    expect(await call(SARA, "public.respond_invitation($1, true)", [invite])).toBe("ok");
    expect(await call(SARA, "public.respond_invitation($1, true)", [invite])).toBe("not_pending");
    const rows = await members(space);
    expect(rows).toHaveLength(2);
    expect(rows[1].history_from).not.toBeNull();
    const seen = await as(SARA, "select username, role, full_history from public.list_space_members($1)", [space]);
    expect(seen.rows).toEqual([
      { username: "amna", role: "owner", full_history: true },
      { username: "sara_k", role: "member", full_history: false },
    ]);
    expect((await as(SARA, "select name from public.shared_spaces")).rows).toEqual([{ name: "Me and Sara" }]);
  });

  it("HIS-T4: a member cannot invite, widen history, or manage others", async () => {
    expect(await call(SARA, "public.send_invitation($1, 'zain', true)", [space])).toBe("not_allowed");
    expect(await call(SARA, "public.remove_member($1, 'amna')", [space])).toBe("not_allowed");
    expect(await call(AMNA, "public.send_invitation($1, 'sara_k')", [space])).toBe("already_member");
  });

  it("includes history only when the creator chose it", async () => {
    expect(await call(AMNA, "public.send_invitation($1, 'zain', true)", [space])).toBe("ok");
    await call(ZAIN, "public.respond_invitation($1, true)", [await invitationFor(ZAIN, space)]);
    expect((await members(space))[2]).toMatchObject({ user_id: ZAIN, history_from: null });
  });

  it("INV-T12 and removal: access ends at once and a new invitation is needed", async () => {
    expect(await call(AMNA, "public.remove_member($1, 'zain')", [space])).toBe("ok");
    expect((await as(ZAIN, "select * from public.shared_spaces")).rows).toEqual([]);
    expect((await as(ZAIN, "select * from public.list_space_members($1)", [space])).rows).toEqual([]);
    expect(await call(AMNA, "public.remove_member($1, 'amna')", [space])).toBe("not_found");
    // Re-invited without history: the earlier full access does not return.
    expect(await call(AMNA, "public.send_invitation($1, 'zain')", [space])).toBe("ok");
    await call(ZAIN, "public.respond_invitation($1, true)", [await invitationFor(ZAIN, space)]);
    expect((await members(space))[2].history_from).not.toBeNull();
    expect(await call(ZAIN, "public.leave_space($1)", [space])).toBe("ok");
    expect(await call(AMNA, "public.leave_space($1)", [space])).toBe("not_found");
  });

  it("INV-T9: declined, revoked and expired invitations cannot be accepted", async () => {
    const answer = async (invite: string) => call(ZAIN, "public.respond_invitation($1, true)", [invite]);
    await call(AMNA, "public.send_invitation($1, 'zain')", [space]);
    let invite = await invitationFor(ZAIN, space);
    expect(await call(ZAIN, "public.respond_invitation($1, false)", [invite])).toBe("ok");
    expect(await answer(invite)).toBe("not_pending");

    await call(AMNA, "public.send_invitation($1, 'zain')", [space]);
    invite = await invitationFor(ZAIN, space);
    expect(await call(ZAIN, "public.revoke_invitation($1)", [invite])).toBe("not_found");
    expect(await call(AMNA, "public.revoke_invitation($1)", [invite])).toBe("ok");
    expect(await answer(invite)).toBe("not_pending");

    await call(AMNA, "public.send_invitation($1, 'zain')", [space]);
    invite = await invitationFor(ZAIN, space);
    await db.query("update public.invitations set expires_at = now() - interval '1 minute' where id = $1", [invite]);
    const listed = await as(ZAIN, "select status from public.list_my_invitations() where id = $1", [invite]);
    expect(listed.rows).toEqual([{ status: "expired" }]);
    expect(await answer(invite)).toBe("expired");
    // A fresh invitation is possible afterwards.
    expect(await call(AMNA, "public.send_invitation($1, 'zain')", [space])).toBe("ok");
    expect((await members(space))[2].status).toBe("left");
  });

  it("search is exact, normalised and returns only the name", async () => {
    await db.exec("delete from private.rate_events");
    expect((await as(AMNA, "select * from public.find_user(' @Sara_K ')")).rows).toEqual([
      { status: "ok", username: "sara_k", display_name: "New member" },
    ]);
    for (const partial of ["sara", "%", "sara_%"]) {
      expect((await as(AMNA, "select status, username from public.find_user($1)", [partial])).rows).toEqual([
        { status: "not_found", username: null },
      ]);
    }
  });

  it("limits repeated searches per minute and per day, and says so", async () => {
    await db.exec("delete from private.rate_events");
    const search = async () => (await as(AMNA, "select status from public.find_user('sara_k')")).rows[0].status;
    const first: unknown[] = [];
    for (let i = 0; i < 12; i++) first.push(await search());
    expect(first.filter((s) => s === "ok")).toHaveLength(10);
    expect(first.slice(10)).toEqual(["rate_limited", "rate_limited"]);
    // A new minute does not reset the daily allowance.
    for (let round = 0; round < 6; round++) {
      await db.exec("delete from private.rate_events where action = 'lookup_minute'");
      for (let i = 0; i < 10; i++) await search();
    }
    await db.exec("delete from private.rate_events where action = 'lookup_minute'");
    expect(await search()).toBe("rate_limited");
    expect(await call(AMNA, "public.send_invitation($1, 'nobody')", [space])).toBe("rate_limited");
    await db.exec("delete from private.rate_events");
  });

  it("counts username attempts even when the name is taken", async () => {
    await db.query("update public.profiles set username = null where id = $1", [HIRA]);
    await db.exec("delete from private.rate_events");
    const attempts: unknown[] = [];
    for (let i = 0; i < 12; i++) attempts.push(await call(HIRA, "public.set_username('amna')"));
    expect(attempts.slice(0, 10)).toEqual(Array(10).fill("taken"));
    expect(attempts.slice(10)).toEqual(["rate_limited", "rate_limited"]);
    expect(await call(HIRA, "public.set_username('hira')")).toBe("rate_limited");
  });

  it("hides the space name once someone declines, is revoked, expires, leaves or is removed", async () => {
    await db.exec("delete from private.rate_events");
    const names = async () =>
      (await as(ZAIN, "select status, space_name, other_name from public.list_my_invitations()")).rows;
    // Zain currently has: pending (open), expired, revoked, declined and accepted-then-left records.
    const open = (await names()).filter((r) => r.status === "pending");
    expect(open).toEqual([{ status: "pending", space_name: "Me and Sara", other_name: "New member" }]);
    await db.query("update public.shared_spaces set name = 'Secret new name' where id = $1", [space]);
    for (const row of (await names()).filter((r) => r.status !== "pending")) {
      expect(row).toMatchObject({ space_name: null, other_name: null });
    }
    await call(ZAIN, "public.respond_invitation($1, false)", [await invitationFor(ZAIN, space)]);
    expect((await names()).every((r) => r.space_name === null)).toBe(true);
    expect((await as(ZAIN, "select * from public.shared_spaces")).rows).toEqual([]);
    // Members, including the sender, still see it.
    expect((await as(AMNA, "select distinct space_name from public.list_my_invitations()")).rows).toEqual([
      { space_name: "Secret new name" },
    ]);
    await call(AMNA, "public.remove_member($1, '@Sara_K')", [space]);
    expect((await as(SARA, "select space_name from public.list_my_invitations()")).rows).toEqual([{ space_name: null }]);
  });

  it("keeps private helpers and the username column closed to clients", async () => {
    for (const sql of [
      "select private.within_rate('x', 1, interval '1 day')",
      "select private.normalise_username('x')",
      "select private.handle_new_user()",
      "update public.profiles set username = 'hacked'",
      "delete from private.rate_events",
    ]) {
      await expect(as(AMNA, sql)).rejects.toThrow(/permission denied|trigger functions/);
    }
  });

  it("never hands ownership to anyone when the creator's account is removed", async () => {
    await call(AMNA, "public.send_invitation($1, 'sara_k')", [space]);
    await call(SARA, "public.respond_invitation($1, true)", [await invitationFor(SARA, space)]);
    await db.query("delete from auth.users where id = $1", [AMNA]);
    const owner = await db.query("select owner_id from public.shared_spaces where id = $1", [space]);
    expect(owner.rows).toEqual([{ owner_id: null }]);
    const roles = await db.query("select role from public.shared_space_members where space_id = $1 and user_id = $2", [space, SARA]);
    expect(roles.rows).toEqual([{ role: "member" }]);
    expect(await call(SARA, "public.send_invitation($1, 'zain')", [space])).toBe("not_allowed");
    expect((await db.query("select * from private.rate_events where user_id = $1", [AMNA])).rows).toEqual([]);
  });

  it("REG-1: an empty answer is never treated as acceptance", async () => {
    await db.exec("delete from private.rate_events");
    await call(SARA, "public.leave_space($1)", [space]);
    await db.query("insert into auth.users (id) values ($1)", [id("e")]);
    await db.query("update public.shared_spaces set owner_id = $1, status = 'active' where id = $2", [HIRA, space]);
    await db.query("update public.profiles set username = 'hira_o' where id = $1", [HIRA]);
    await db.query(
      "insert into public.shared_space_members (space_id, user_id, role) values ($1, $2, 'owner') on conflict (space_id, user_id) do update set status = 'active', role = 'owner'",
      [space, HIRA],
    );
    expect(await call(HIRA, "public.send_invitation($1, 'sara_k')", [space])).toBe("ok");
    const invite = await invitationFor(SARA, space);
    expect(await call(SARA, "public.respond_invitation($1, null)", [invite])).toBe("invalid_response");
    await expect(call(SARA, "public.respond_invitation($1, '')", [invite])).rejects.toThrow();
    const state = await db.query("select status, responded_at from public.invitations where id = $1", [invite]);
    expect(state.rows).toEqual([{ status: "pending", responded_at: null }]);
    expect((await as(SARA, "select * from public.shared_spaces")).rows).toEqual([]);
    expect(await call(SARA, "public.respond_invitation($1, false)", [invite])).toBe("ok");
  });

  it("REG-2: deleting the creator leaves a read-only space with its members and nobody promoted", async () => {
    await db.exec("delete from private.rate_events");
    await call(HIRA, "public.send_invitation($1, 'sara_k')", [space]);
    await call(SARA, "public.respond_invitation($1, true)", [await invitationFor(SARA, space)]);
    await call(HIRA, "public.send_invitation($1, 'zain')", [space]);
    const zainInvite = await invitationFor(ZAIN, space);
    await db.query("delete from auth.users where id = $1", [HIRA]);

    const after = await db.query("select owner_id, status from public.shared_spaces where id = $1", [space]);
    expect(after.rows).toEqual([{ owner_id: null, status: "closing" }]);
    expect((await as(SARA, "select id from public.shared_spaces where id = $1", [space])).rows).toHaveLength(1);
    const owners = await db.query("select 1 from public.shared_space_members where space_id = $1 and role = 'owner'", [space]);
    expect(owners.rows).toEqual([]);
    expect(await call(ZAIN, "public.respond_invitation($1, true)", [zainInvite])).not.toBe("ok");
    expect(await call(SARA, "public.send_invitation($1, 'zain')", [space])).toBe("not_allowed");
    // Even an administrator cannot leave it active without an owner.
    await db.query("update public.shared_spaces set status = 'active' where id = $1", [space]);
    expect((await db.query("select status from public.shared_spaces where id = $1", [space])).rows).toEqual([{ status: "closing" }]);
    const active = await db.query("select 1 from public.shared_spaces where owner_id is null and status <> 'closing'");
    expect(active.rows).toEqual([]);
    expect(await call(SARA, "public.leave_space($1)", [space])).toBe("ok");
    expect((await db.query("select 1 from public.shared_spaces where id = $1", [space])).rows).toHaveLength(1);
  });
});

