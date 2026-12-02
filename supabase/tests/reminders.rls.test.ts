/**
 * Reminders against the real project, once the migration is applied. Temporary
 * accounts only; they and their space are removed afterwards.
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
const applied = appliedMigrations.includes("20261201000000_reminders.sql");
// The deletion-with-source rule and the detach action come from the second migration.
const linked = appliedMigrations.includes("20261202000000_reminder_source_links.sql");

type Person = { id: string; name: string; client: SupabaseClient };
const people: Person[] = [];
let space: string;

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
const save = async (who: Person, title: string, extra: Record<string, unknown> = {}) =>
  (await who.client.rpc("save_reminder", {
    p_id: null, p_space: null, p_title: title, p_notes: "", p_local: "2030-01-01 09:00", p_timezone: "Asia/Karachi", p_repeat: "none", ...extra,
  })).data?.[0] as { status: string; id: string };
const titles = async (who: Person) => ((await who.client.from("reminders").select("title").order("title")).data ?? []).map((r) => r.title);

let amna: Person;
let sara: Person;
let zain: Person;

describe.skipIf(!applied)("Reminders (live)", () => {
  beforeAll(async () => {
    [amna, sara, zain] = [await person(), await person(), await person()];
    space = (await amna.client.rpc("create_space", { p_name: "Reminder test" })).data;
    await amna.client.rpc("send_invitation", { p_space: space, p_username: sara.name });
    const invite = (await sara.client.rpc("list_my_invitations")).data[0];
    await sara.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });
  }, 60000);

  afterAll(async () => {
    if (space) await admin.from("shared_spaces").delete().eq("id", space);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it.runIf(linked)("is deleted with its diary entry unless detached", async () => {
    const entry = async (body: string) => (await amna.client.from("diary_entries").insert({ body_text: body }).select("id").single()).data!.id as string;
    const [gone, kept] = [await entry("temporary words"), await entry("more temporary words")];
    const linked = await save(amna, "Goes with the entry", { p_source_entry: gone });
    const detached = await save(amna, "Stays on its own", { p_source_entry: kept });
    expect((await sara.client.rpc("detach_reminder_source", { p_id: detached.id })).data).toBe("not_found");
    expect((await amna.client.rpc("detach_reminder_source", { p_id: detached.id })).data).toBe("ok");
    for (const id of [gone, kept]) await amna.client.from("diary_entries").delete().eq("id", id);
    const left = await titles(amna);
    expect(left).toContain("Stays on its own");
    expect(left).not.toContain("Goes with the entry");
    expect(linked.status).toBe("ok");
  });

  it("keeps personal reminders private, also against direct requests", async () => {
    const mine = await save(amna, "Private one");
    expect(mine.status).toBe("ok");
    expect(await titles(sara)).toEqual([]);
    expect(await titles(zain)).toEqual([]);
    expect((await createClient(url, key, options).from("reminders").select("*")).error).not.toBeNull();
    expect((await sara.client.rpc("delete_reminder", { p_id: mine.id })).data).toBe("not_found");
    expect((await amna.client.from("reminders").update({ title: "x" }).eq("id", mine.id).select()).error?.code).toBe("42501");
  });

  it("stays after memory permission is withdrawn, and goes when the page is removed", async () => {
    const spread = (await amna.client.rpc("create_spread", { p_space: space, p_date: "2026-12-01" })).data;
    const page = (await amna.client.rpc("open_page", { p_spread: spread })).data;
    await amna.client.rpc("save_page", { p_page: page, p_update: "eA==", p_body: "Picnic on Friday", p_base_version: 0 });
    await amna.client.rpc("add_to_memories", { p_page: page });
    expect((await save(sara, "Picnic", { p_space: space, p_source_pages: [page] })).status).toBe("ok");
    await amna.client.rpc("remove_from_memories", { p_page: page });
    expect((await sara.client.rpc("list_shared_memories", { p_space: space })).data).toEqual([]);
    expect(await titles(sara)).toContain("Picnic");
    await amna.client.rpc("remove_page", { p_page: page });
    expect(await titles(sara)).not.toContain("Picnic");
  });

  it("shares a space reminder with its members only, and stops after removal", async () => {
    const shared = await save(amna, "Shared one", { p_space: space });
    expect(shared.status).toBe("ok");
    expect(await titles(sara)).toEqual(["Shared one"]);
    expect(await titles(zain)).toEqual([]);
    expect((await save(zain, "intruder", { p_space: space })).status).toBe("not_allowed");
    expect((await save(sara, "changed", { p_id: shared.id })).status).toBe("not_found");
    await amna.client.rpc("remove_member", { p_space: space, p_username: sara.name });
    expect(await titles(sara)).toEqual([]);
  });
});
