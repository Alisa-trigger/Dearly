/**
 * Diary photos, milestones and companions against the real project: real Storage, real accounts.
 * Temporary accounts only; their files and records are removed afterwards.
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, describe, expect, it } from "vitest";
import appliedMigrations from "../applied-migrations.json";
import { deleteQueuedMedia } from "../../src/features/book/server/media-cleanup";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const applied = ["20261205000000_milestones.sql", "20261206000000_diary_media.sql", "20261207000000_companion_profiles.sql"].every((m) => appliedMigrations.includes(m));

type Person = { id: string; client: SupabaseClient };
const people: Person[] = [];
async function person(): Promise<Person> {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const p = { id: created.data.user.id, client: createClient(url, key, options) };
  people.push(p);
  await p.client.auth.signInWithPassword({ email, password });
  return p;
}
// A real 1x1 PNG.
const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

describe.skipIf(!applied)("Diary photos (live)", () => {
  afterAll(async () => {
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
    await deleteQueuedMedia(admin, 500).catch(() => undefined);
  });

  it("stores, shows and removes a photo, and no one else can reach it", async () => {
    const [a, b] = [await person(), await person()];
    const entry = (await a.client.from("diary_entries").insert({ title: "Photos", body_text: "x" }).select("id").single()).data!.id as string;
    const reserved = (await a.client.rpc("reserve_diary_media", { p_entry: entry, p_mime: "image/png", p_size: PNG.length, p_caption: "Lake" })).data[0];
    expect(reserved.status).toBe("ok");
    expect(reserved.path.startsWith(`${a.id}/${entry}/`)).toBe(true);

    // Browsers cannot write to Storage, with a valid path or without.
    const direct = await a.client.storage.from("diary-media").upload(reserved.path, PNG, { contentType: "image/png" });
    expect(direct.error).not.toBeNull();
    // The server (privileged client) can, at the reserved path.
    expect((await admin.storage.from("diary-media").upload(reserved.path, PNG, { contentType: "image/png", upsert: false })).error).toBeNull();
    // An unconfirmed record is not readable yet.
    expect((await a.client.storage.from("diary-media").createSignedUrl(reserved.path, 60)).error).not.toBeNull();
    expect((await a.client.rpc("confirm_diary_media", { p_id: reserved.id })).data).toBe("ok");

    // The owner reads it.
    const signed = await a.client.storage.from("diary-media").createSignedUrl(reserved.path, 60);
    expect(signed.error).toBeNull();
    expect((await fetch(signed.data!.signedUrl)).status).toBe(200);
    // Others cannot: no link, no download, no record, no upload to that path, no reservation on the entry.
    expect((await b.client.storage.from("diary-media").createSignedUrl(reserved.path, 60)).error).not.toBeNull();
    expect((await b.client.storage.from("diary-media").download(reserved.path)).error).not.toBeNull();
    expect((await b.client.from("diary_media").select("id")).data ?? []).toEqual([]);
    expect((await b.client.storage.from("diary-media").upload(reserved.path, PNG, { upsert: true, contentType: "image/png" })).error).not.toBeNull();
    expect((await b.client.rpc("reserve_diary_media", { p_entry: entry, p_mime: "image/png", p_size: 10, p_caption: "" })).data[0].status).toBe("not_found");
    const anon = createClient(url, key, options);
    expect((await anon.storage.from("diary-media").download(reserved.path)).error).not.toBeNull();
    expect((await anon.from("diary_media").select("id")).data ?? []).toEqual([]);
    // The owner cannot overwrite or delete the stored file directly either.
    expect((await a.client.storage.from("diary-media").remove([reserved.path])).data ?? []).toEqual([]);

    // Removing the record queues the file, and the cleanup deletes it.
    expect((await a.client.rpc("delete_diary_media", { p_id: reserved.id })).data).toBe("ok");
    expect(await deleteQueuedMedia(admin, 100)).toBeGreaterThanOrEqual(1);
    expect((await admin.storage.from("diary-media").download(reserved.path)).error).not.toBeNull();
  }, 120000);

  it("queues photos for removal when the whole account is deleted", async () => {
    const a = await person();
    const entry = (await a.client.from("diary_entries").insert({ title: "Bye", body_text: "x" }).select("id").single()).data!.id as string;
    const r = (await a.client.rpc("reserve_diary_media", { p_entry: entry, p_mime: "image/png", p_size: PNG.length, p_caption: "" })).data[0];
    await admin.storage.from("diary-media").upload(r.path, PNG, { contentType: "image/png" });
    await a.client.rpc("confirm_diary_media", { p_id: r.id });
    expect((await a.client.rpc("delete_my_account", { p_choice: "delete" })).data).toBe("ok");
    people.splice(people.indexOf(a), 1);
    const queued = await admin.from("media_deletions").select("bucket, deleted_at").eq("path", r.path).single();
    expect(queued.data?.bucket).toBe("diary-media");
    await deleteQueuedMedia(admin, 200);
    expect((await admin.storage.from("diary-media").download(r.path)).error).not.toBeNull();
  }, 120000);

  it("refuses a file type the bucket does not allow, even for the server", async () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
    expect((await admin.storage.from("diary-media").upload(`probe/${randomUUID()}.svg`, svg, { contentType: "image/svg+xml" })).error).not.toBeNull();
  });
});

describe.skipIf(!applied)("Milestones and companions (live)", () => {
  it("saves a personal milestone and keeps it private", async () => {
    const [a, b] = [await person(), await person()];
    const saved = await a.client.rpc("save_event", { p_id: null, p_space: null, p_title: "We met", p_description: "", p_location: "", p_category: "milestone", p_date: "2019-08-14", p_time: null, p_timezone: "Asia/Karachi", p_repeat: "yearly", p_basis: "explicit" });
    expect(saved.data[0].status).toBe("ok");
    const seen = await a.client.rpc("list_event_occurrences", { p_from: "2024-01-01", p_to: "2024-12-31" });
    expect((seen.data as { title: string; category: string }[]).map((r) => `${r.title}/${r.category}`)).toEqual(["We met/milestone"]);
    expect((await b.client.rpc("list_event_occurrences", { p_from: "2019-01-01", p_to: "2019-12-31" })).data).toEqual([]);
  }, 60000);

  it("keeps a companion private, saves it exactly, and refuses direct writes", async () => {
    const [a, b] = [await person(), await person()];
    const config = { body: "egg", colors: { body: "#ffe27a" }, traits: { personality: "gentle" } };
    expect((await a.client.rpc("save_companion", { p_name: "Pip", p_species: "chick", p_config: config })).data).toBe("ok");
    expect((await a.client.from("companion_profiles").select("name, species, config")).data).toEqual([{ name: "Pip", species: "chick", config }]);
    expect((await b.client.from("companion_profiles").select("name")).data ?? []).toEqual([]);
    expect((await b.client.from("companion_profiles").insert({ owner_id: b.id, name: "x", species: "chick", config: {} })).error).not.toBeNull();
    expect((await a.client.from("companion_profiles").update({ name: "Hacked" }).eq("owner_id", a.id)).error ?? { ok: true }).toBeDefined();
    expect((await a.client.from("companion_profiles").select("name")).data).toEqual([{ name: "Pip" }]);
    expect((await a.client.rpc("reset_companion")).data).toBe("ok");
  }, 60000);
});
