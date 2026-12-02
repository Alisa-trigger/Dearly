/**
 * Understanding Cards against the real project, once the migration is applied.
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
const applied = appliedMigrations.includes("20261203010000_understanding_cards.sql");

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
const card = async (who: Person, answer = "Text first.") =>
  (await who.client.rpc("save_card", { p_id: null, p_kind: "communication", p_prompt: "How I like to be reached", p_answer: answer })).data?.[0] as { status: string; id: string };
const mine = async (who: Person) => ((await who.client.rpc("list_cards_shared_with_me")).data ?? []) as { card_id: string; owner_username: string; answer: string; via_space: string | null }[];
const inSpace = async (who: Person) => ((await who.client.rpc("list_space_cards", { p_space: space })).data ?? []) as { owner_username: string; answer: string }[];

describe.skipIf(!applied)("Understanding Cards (live)", () => {
  beforeAll(async () => {
    [amna, sara, zain] = [await person(), await person(), await person()];
    space = (await amna.client.rpc("create_space", { p_name: "Card test" })).data;
    await amna.client.rpc("send_invitation", { p_space: space, p_username: sara.name });
    const invite = (await sara.client.rpc("list_my_invitations")).data[0];
    await sara.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });
  }, 60000);

  afterAll(async () => {
    if (space) await admin.from("shared_spaces").delete().eq("id", space);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("keeps cards private by default, also against direct requests", async () => {
    const made = await card(amna);
    expect(made.status).toBe("ok");
    for (const who of [sara, zain]) {
      expect(((await who.client.from("understanding_cards").select("*")).data ?? [])).toEqual([]);
      expect(await mine(who)).toEqual([]);
      expect((await who.client.rpc("delete_card", { p_id: made.id })).data).toBe("not_found");
    }
    expect((await createClient(url, key, options).from("understanding_cards").select("*")).error).not.toBeNull();
    expect((await sara.client.from("understanding_cards").update({ answer: "x" }).eq("id", made.id).select()).error?.code).toBe("42501");
    expect((await sara.client.from("understanding_shares").insert({ card_id: made.id, recipient_id: sara.id }).select()).error?.code).toBe("42501");
  });

  it("shares with one person only, never exposes the owner's id, and stops at once when revoked", async () => {
    const made = await card(amna, "Quiet after work.");
    expect((await amna.client.rpc("share_card", { p_id: made.id, p_username: zain.name, p_space: null })).data).toBe("not_eligible");
    expect((await amna.client.rpc("share_card", { p_id: made.id, p_username: sara.name, p_space: null })).data).toBe("ok");
    const seen = (await mine(sara)).filter((c) => c.answer === "Quiet after work.");
    expect(seen).toHaveLength(1);
    expect(seen[0].owner_username).toBe(amna.name);
    expect(JSON.stringify(seen)).not.toContain(amna.id);
    expect(await mine(zain)).toEqual([]);
    const share = ((await amna.client.rpc("list_card_shares", { p_card: made.id })).data as { share_id: string }[])[0].share_id;
    expect((await sara.client.rpc("revoke_share", { p_share: share })).data).toBe("not_found");
    expect((await amna.client.rpc("revoke_share", { p_share: share })).data).toBe("ok");
    expect((await mine(sara)).filter((c) => c.answer === "Quiet after work.")).toEqual([]);
  });

  it("shares with a space for its members only, and ends when the member is removed", async () => {
    const made = await card(amna, "Space-wide words.");
    expect((await zain.client.rpc("share_card", { p_id: made.id, p_username: null, p_space: space })).data).toBe("not_found");
    expect((await amna.client.rpc("share_card", { p_id: made.id, p_username: null, p_space: space })).data).toBe("ok");
    expect((await inSpace(sara)).map((c) => c.answer)).toContain("Space-wide words.");
    expect(await inSpace(zain)).toEqual([]);
    await amna.client.rpc("remove_member", { p_space: space, p_username: sara.name });
    expect(await inSpace(sara)).toEqual([]);
  });
});
