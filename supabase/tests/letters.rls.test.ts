/**
 * Letters against the real project, once the letters migration is applied.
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
const applied = appliedMigrations.includes("20261203000000_letters.sql");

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
const draft = async (who: Person, to: string | null, subject: string, body: string, id: string | null = null) =>
  (await who.client.rpc("save_letter", { p_id: id, p_to: to, p_subject: subject, p_body: body })).data?.[0] as { status: string; id: string };
const inbox = async (who: Person) => ((await who.client.rpc("list_received_letters")).data ?? []) as { id: string; sender_username: string | null; subject: string }[];

describe.skipIf(!applied)("Letters (live)", () => {
  beforeAll(async () => {
    [amna, sara, zain] = [await person(), await person(), await person()];
    space = (await amna.client.rpc("create_space", { p_name: "Letter test" })).data;
    await amna.client.rpc("send_invitation", { p_space: space, p_username: sara.name });
    const invite = (await sara.client.rpc("list_my_invitations")).data[0];
    await sara.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });
  }, 60000);

  afterAll(async () => {
    if (space) await admin.from("shared_spaces").delete().eq("id", space);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("keeps drafts private, also against direct requests", async () => {
    const mine = await draft(amna, sara.name, "Private draft", "Only for me.");
    expect(mine.status).toBe("ok");
    expect(((await sara.client.from("letters").select("*")).data ?? [])).toEqual([]);
    expect(((await zain.client.from("letters").select("*")).data ?? [])).toEqual([]);
    expect((await createClient(url, key, options).from("letters").select("*")).error).not.toBeNull();
    expect((await sara.client.rpc("send_letter", { p_id: mine.id })).data).toBe("not_found");
    expect((await sara.client.rpc("delete_letter", { p_id: mine.id })).data).toBe("not_found");
    expect((await amna.client.from("letters").update({ status: "sent" }).eq("id", mine.id).select()).error?.code).toBe("42501");
    expect((await amna.client.from("sent_letters").select("*")).error?.code).toBe("42501");
  });

  it("refuses someone who shares no space, and does not reveal that they exist", async () => {
    expect((await draft(amna, zain.name, "x", "y")).status).toBe("not_eligible");
    expect((await amna.client.rpc("find_letter_recipient", { p_username: zain.name })).data?.[0].status).toBe("not_found");
    expect((await amna.client.rpc("find_letter_recipient", { p_username: sara.name })).data?.[0].status).toBe("ok");
  });

  it("sends one independent copy that only the recipient can open, and locks the original", async () => {
    const made = await draft(amna, sara.name, "For Sara", "Come to the lake.");
    expect((await amna.client.rpc("send_letter", { p_id: made.id })).data).toBe("ok");
    expect((await amna.client.rpc("send_letter", { p_id: made.id })).data).toBe("already_sent");
    expect((await draft(amna, sara.name, "Changed", "x", made.id)).status).toBe("locked");
    const received = (await inbox(sara)).filter((l) => l.subject === "For Sara");
    expect(received).toHaveLength(1);
    expect(received[0].sender_username).toBe(amna.name);
    expect(Object.keys(received[0]).sort()).toEqual(["id", "opened_at", "sender_username", "sent_at", "subject"]);
    expect(await inbox(zain)).toEqual([]);
    expect(await inbox(amna)).toEqual([]);
    const copy = received[0].id;
    expect(((await zain.client.rpc("open_received_letter", { p_id: copy })).data ?? [])).toEqual([]);
    expect(((await amna.client.rpc("open_received_letter", { p_id: copy })).data ?? [])).toEqual([]);
    const opened = (await sara.client.rpc("open_received_letter", { p_id: copy })).data?.[0];
    expect(opened).toMatchObject({ body_text: "Come to the lake.", sender_username: amna.name });
    expect(opened.opened_at).not.toBeNull();
  });

  it("keeps each side's record when the other deletes theirs", async () => {
    const made = await draft(amna, sara.name, "Delete test", "Words.");
    await amna.client.rpc("send_letter", { p_id: made.id });
    const copy = (await inbox(sara)).find((l) => l.subject === "Delete test")!;
    expect((await amna.client.rpc("delete_letter", { p_id: made.id })).data).toBe("ok");
    expect((await inbox(sara)).map((l) => l.subject)).toContain("Delete test");
    expect((await sara.client.rpc("delete_received_letter", { p_id: copy.id })).data).toBe("ok");
    expect((await inbox(sara)).map((l) => l.subject)).not.toContain("Delete test");
  });

  it("stops letters to someone removed from the space, but keeps what was already sent", async () => {
    const before = await draft(sara, amna.name, "Before", "Sent while we shared a space.");
    await sara.client.rpc("send_letter", { p_id: before.id });
    await amna.client.rpc("remove_member", { p_space: space, p_username: sara.name });
    expect((await inbox(amna)).map((l) => l.subject)).toContain("Before");
    expect((await draft(sara, amna.name, "After", "x")).status).toBe("not_eligible");
  });
});
