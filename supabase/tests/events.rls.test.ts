/**
 * Upcoming Events against the real project, once the events migration is applied.
 * Temporary accounts only; they and their space are removed afterwards.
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
const applied = appliedMigrations.includes("20261202010000_events_and_sources.sql");

type Person = { id: string; name: string; client: SupabaseClient };
const people: Person[] = [];
let space: string;
let amna: Person;
let sara: Person;
let zain: Person;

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
const saveEvent = async (who: Person, title: string, extra: Record<string, unknown> = {}) =>
  (await who.client.rpc("save_event", {
    p_id: null, p_space: null, p_title: title, p_description: "", p_location: "Lahore", p_category: "plan", p_date: "2030-06-01",
    p_time: null, p_timezone: "Asia/Karachi", p_repeat: "none", p_basis: "explicit", p_entries: null, p_pages: null, ...extra,
  })).data?.[0] as { status: string; id: string };
const titles = async (who: Person) => ((await who.client.from("events").select("title").order("title")).data ?? []).map((r) => r.title);

describe.skipIf(!applied)("Upcoming Events (live)", () => {
  beforeAll(async () => {
    [amna, sara, zain] = [await person(), await person(), await person()];
    space = (await amna.client.rpc("create_space", { p_name: "Event test" })).data;
    await amna.client.rpc("send_invitation", { p_space: space, p_username: sara.name });
    const invite = (await sara.client.rpc("list_my_invitations")).data[0];
    await sara.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });
  }, 60000);

  afterAll(async () => {
    if (space) await admin.from("shared_spaces").delete().eq("id", space);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("keeps personal events private, also against direct requests", async () => {
    const mine = await saveEvent(amna, "Private plan");
    expect(mine.status).toBe("ok");
    expect(await titles(sara)).toEqual([]);
    expect(await titles(zain)).toEqual([]);
    expect((await createClient(url, key, options).from("events").select("*")).error).not.toBeNull();
    expect((await sara.client.rpc("delete_event", { p_id: mine.id })).data).toBe("not_found");
    expect((await amna.client.from("events").update({ title: "x" }).eq("id", mine.id).select()).error?.code).toBe("42501");
    expect((await amna.client.from("events").insert({ title: "direct", starts_on: "2030-01-01", timezone: "UTC", owner_id: amna.id }).select()).error).not.toBeNull();
  });

  it("lists occurrences with repeats, and nothing for outsiders", async () => {
    await saveEvent(amna, "Anniversary", { p_category: "anniversary", p_repeat: "yearly", p_date: "2020-06-01" });
    const mine = (await amna.client.rpc("list_event_occurrences", { p_from: "2031-06-01", p_to: "2031-06-01" })).data as { title: string }[];
    expect(mine.map((o) => o.title)).toEqual(["Anniversary"]);
    expect((await zain.client.rpc("list_event_occurrences", { p_from: "2031-06-01", p_to: "2031-06-01" })).data).toEqual([]);
  });

  it("shares a space event with its members, names its creator, and stops after removal", async () => {
    const shared = await saveEvent(amna, "Shared trip", { p_space: space });
    expect(shared.status).toBe("ok");
    expect(await titles(sara)).toContain("Shared trip");
    expect(await titles(zain)).not.toContain("Shared trip");
    expect((await saveEvent(zain, "intruder", { p_space: space })).status).toBe("not_allowed");
    const seen = (await sara.client.rpc("list_event_occurrences", { p_from: "2030-06-01", p_to: "2030-06-01", p_space: space })).data as { created_by_username: string; space_name: string }[];
    expect(seen.map((o) => [o.created_by_username, o.space_name])).toEqual([[amna.name, "Event test"]]);
    await amna.client.rpc("remove_member", { p_space: space, p_username: sara.name });
    expect(await titles(sara)).not.toContain("Shared trip");
  });

  it("is deleted with its diary entry unless detached, and its reminders go with it", async () => {
    const entry = async (body: string) => (await amna.client.from("diary_entries").insert({ body_text: body }).select("id").single()).data!.id as string;
    const [gone, kept] = [await entry("temporary words"), await entry("more temporary words")];
    const linked = await saveEvent(amna, "Goes with the entry", { p_entries: [gone], p_date: "2030-07-01" });
    const detached = await saveEvent(amna, "Stays on its own", { p_entries: [kept], p_date: "2030-07-02" });
    const reminder = await amna.client.rpc("save_reminder", {
      p_id: null, p_space: null, p_title: "Reminder for it", p_notes: "", p_local: "2030-06-30 09:00", p_timezone: "Asia/Karachi",
      p_repeat: "none", p_source_entry: null, p_source_pages: null, p_event: linked.id,
    });
    expect(reminder.data?.[0].status).toBe("ok");
    expect((await sara.client.rpc("detach_event_sources", { p_id: detached.id })).data).toBe("not_found");
    expect((await amna.client.rpc("detach_event_sources", { p_id: detached.id })).data).toBe("ok");
    for (const id of [gone, kept]) await amna.client.from("diary_entries").delete().eq("id", id);
    const left = await titles(amna);
    expect(left).toContain("Stays on its own");
    expect(left).not.toContain("Goes with the entry");
    expect(((await amna.client.from("reminders").select("title")).data ?? []).map((r) => r.title)).not.toContain("Reminder for it");
  });
});
