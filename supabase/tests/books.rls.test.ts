/**
 * Our Diary against the real project: two accounts, live delivery, permissions,
 * history, consent, drafts and files. Temporary accounts are deleted afterwards.
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import appliedMigrations from "../applied-migrations.json";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const applied = !(await admin.from("books").select("id").limit(1)).error;
const fixed = !(await admin.from("media_deletions").select("path").limit(1)).error;
// Listed once the owner has applied it: browsers can then no longer upload directly.
const hardened = appliedMigrations.includes("20261130020000_book_media_hardening.sql");

type Person = { id: string; name: string; client: SupabaseClient; email: string; password: string; heard: string[] };
const people: Person[] = [];
const spaces: string[] = [];
const files: string[] = [];
const b64 = (text: string) => Buffer.from(text).toString("base64");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function person(): Promise<Person> {
  const email = `rls-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = createClient(url, publishable, options);
  const entry = { id: created.data.user.id, name: `t_${randomUUID().replaceAll("-", "").slice(0, 14)}`, client, email, password, heard: [] };
  people.push(entry);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  await client.rpc("set_username", { p_username: entry.name });
  return entry;
}

async function rpc(who: Person, fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await who.client.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.code} ${error.message}`);
  return data;
}
const save = async (who: Person, page: string, body: string, base: number) =>
  (await rpc(who, "save_page", { p_page: page, p_update: b64(body), p_body: body, p_base_version: base }))[0];
const memories = async (who: Person) =>
  ((await rpc(who, "list_shared_memories", { p_space: space })) as { body_text: string }[]).map((m) => m.body_text);

/** Collects the text of pages delivered live to this person. */
async function listen(who: Person) {
  await who.client.realtime.setAuth();
  await new Promise<void>((resolve, reject) => {
    who.client
      .channel(`test-${who.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "book_pages", filter: `space_id=eq.${space}` }, (payload) => {
        who.heard.push((payload.new as { body_text: string }).body_text);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") resolve();
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") reject(new Error(status));
      });
  });
}
async function hears(who: Person, text: string, ms = 15000) {
  for (let waited = 0; waited < ms; waited += 250) {
    if (who.heard.includes(text)) return true;
    await wait(250);
  }
  return false;
}

let amna: Person;
let sara: Person;
let zain: Person;
let space: string;
let early: string;
let spread: string;
let amnaPage: string;
let saraPage: string;

describe.skipIf(!applied)("Our Diary (live)", () => {
  beforeAll(async () => {
    [amna, sara, zain] = [await person(), await person(), await person()];
    space = await rpc(amna, "create_space", { p_name: "Book test" });
    spaces.push(space);
    early = await rpc(amna, "create_spread", { p_space: space, p_date: "2026-03-01" });
    const earlyPage = await rpc(amna, "open_page", { p_spread: early });
    await save(amna, earlyPage, "before Sara joined", 0);
    await rpc(amna, "add_to_memories", { p_page: earlyPage });
    await wait(1500);
    await rpc(amna, "send_invitation", { p_space: space, p_username: sara.name });
    const invite = (await rpc(sara, "list_my_invitations")).find((i: { status: string }) => i.status === "pending");
    await rpc(sara, "respond_invitation", { p_invitation: invite.id, p_accept: true });
    spread = await rpc(amna, "create_spread", { p_space: space, p_date: "2026-11-29" });
    amnaPage = await rpc(amna, "open_page", { p_spread: spread });
    saraPage = await rpc(sara, "open_page", { p_spread: spread });
    for (const who of [amna, sara, zain]) await listen(who);
    await wait(3000);
  }, 90000);

  afterAll(async () => {
    for (const who of people) await who.client.removeAllChannels();
    if (files.length) await admin.storage.from("book-media").remove(files);
    for (const id of spaces) await admin.from("shared_spaces").delete().eq("id", id);
    // Only this run's queue rows; the files themselves were removed above.
    for (const id of spaces) await admin.from("media_deletions").delete().like("path", `${id}/%`);
    for (const p of people) await admin.auth.admin.deleteUser(p.id);
  });

  it("two people write at the same moment and each receives the other's page", async () => {
    const results = await Promise.all([save(amna, amnaPage, "amna live", 0), save(sara, saraPage, "sara live", 0)]);
    expect(results).toEqual([{ status: "ok", version: 1 }, { status: "ok", version: 1 }]);
    expect(await hears(sara, "amna live")).toBe(true);
    expect(await hears(amna, "sara live")).toBe(true);
    expect(zain.heard).toEqual([]);
  }, 40000);

  it("each can edit only their own page", async () => {
    expect(await save(sara, amnaPage, "hacked", 1)).toMatchObject({ status: "not_allowed" });
    expect(await save(zain, amnaPage, "hacked", 1)).toMatchObject({ status: "not_allowed" });
    expect((await sara.client.from("book_pages").update({ body_text: "x" }).eq("id", amnaPage).select()).error?.code).toBe("42501");
    expect((await zain.client.from("book_pages").select("*").eq("space_id", space)).data).toEqual([]);
  });

  it("an out-of-date save is refused", async () => {
    expect(await save(amna, amnaPage, "old device", 0)).toEqual({ status: "stale", version: 1 });
  });

  it("history access: a new member cannot read earlier spreads or their memories", async () => {
    expect((await sara.client.from("book_spreads").select("id")).data).toEqual([{ id: spread }]);
    expect((await sara.client.from("book_pages").select("*").eq("spread_id", early)).data).toEqual([]);
    expect(await rpc(sara, "open_page", { p_spread: early })).toBeNull();
    expect(await memories(sara)).toEqual([]);
    expect(await memories(amna)).toEqual(["before Sara joined"]);
  });

  it("pausing one page keeps the draft private and leaves the other writing", async () => {
    expect(await rpc(amna, "pause_page", { p_page: amnaPage })).toBe("ok");
    expect(await save(amna, amnaPage, "not live", 1)).toMatchObject({ status: "paused" });
    expect(await rpc(amna, "save_draft", { p_page: amnaPage, p_state: b64("s"), p_body: "private draft" })).toBe("ok");
    expect((await sara.client.from("page_drafts").select("*")).data).toEqual([]);
    expect(await save(sara, saraPage, "sara continues", 1)).toMatchObject({ status: "ok" });
    expect(await hears(amna, "sara continues")).toBe(true);
    expect(sara.heard).not.toContain("private draft");
  }, 40000);

  it("a draft survives signing in again and publishes on resume", async () => {
    const again = createClient(url, publishable, options);
    await again.auth.signInWithPassword({ email: amna.email, password: amna.password });
    expect((await again.from("page_drafts").select("body_text").eq("page_id", amnaPage)).data).toEqual([{ body_text: "private draft" }]);
    const resumed = await rpc(amna, "resume_page", { p_page: amnaPage, p_update: b64("u"), p_body: "private draft", p_base_version: 1 });
    expect(resumed[0]).toEqual({ status: "ok", version: 2 });
    expect(await hears(sara, "private draft")).toBe(true);
    expect((await amna.client.from("page_drafts").select("*")).data).toEqual([]);
  }, 40000);

  it("consent: only after the author adds it, suspended by edits, withdrawn at once", async () => {
    expect(await memories(sara)).toEqual([]);
    expect(await rpc(sara, "add_to_memories", { p_page: amnaPage })).toBe("not_allowed");
    expect(await rpc(amna, "add_to_memories", { p_page: amnaPage })).toBe("ok");
    expect(await memories(sara)).toEqual(["private draft"]);
    await save(amna, amnaPage, "edited since", 2);
    expect(await memories(sara)).toEqual([]);
    await rpc(amna, "add_to_memories", { p_page: amnaPage });
    expect(await memories(sara)).toEqual(["edited since"]);
    expect(await rpc(amna, "remove_from_memories", { p_page: amnaPage })).toBe("ok");
    expect(await memories(sara)).toEqual([]);
    expect(await memories(zain)).toEqual([]);
  });

  it.skipIf(hardened)("files: only the author uploads to their folder; members read; outsiders get nothing", async () => {
    const path = `${space}/${amnaPage}/photo.jpg`;
    const image = new Blob([new Uint8Array([255, 216, 255, 224, 1, 2, 3])], { type: "image/jpeg" });
    const upload = (who: Person, name: string) => who.client.storage.from("book-media").upload(name, image, { contentType: "image/jpeg" });
    expect((await upload(sara, path)).error).not.toBeNull();
    expect((await upload(zain, path)).error).not.toBeNull();
    expect((await upload(amna, path)).error).toBeNull();
    files.push(path);
    expect((await sara.client.storage.from("book-media").download(path)).error).toBeNull();
    expect((await zain.client.storage.from("book-media").download(path)).error).not.toBeNull();
    // A second file nobody downloads before the removal test.
    const unseen = `${space}/${amnaPage}/unseen.jpg`;
    expect((await upload(amna, unseen)).error).toBeNull();
    files.push(unseen);
  });

  it.runIf(hardened)("files: no browser can upload or delete; members read; outsiders get nothing", async () => {
    const path = `${space}/${amnaPage}/photo.jpg`;
    const unseen = `${space}/${amnaPage}/unseen.jpg`;
    const image = new Blob([new Uint8Array([255, 216, 255, 224, 1, 2, 3])], { type: "image/jpeg" });
    for (const who of [amna, sara, zain]) {
      expect((await who.client.storage.from("book-media").upload(path, image, { contentType: "image/jpeg" })).error).not.toBeNull();
      expect((await who.client.storage.from("book-media").createSignedUploadUrl(path)).error).not.toBeNull();
    }
    // Stored by the server, as the future upload endpoint will.
    for (const name of [path, unseen]) {
      expect((await admin.storage.from("book-media").upload(name, image, { contentType: "image/jpeg" })).error).toBeNull();
      files.push(name);
    }
    expect((await sara.client.storage.from("book-media").download(path)).error).toBeNull();
    expect((await zain.client.storage.from("book-media").download(path)).error).not.toBeNull();
    await amna.client.storage.from("book-media").remove([path]);
    expect((await admin.storage.from("book-media").list(`${space}/${amnaPage}`)).data?.map((f) => f.name)).toContain("photo.jpg");
  });

  it.skipIf(!fixed)("after the corrective migration: no upload while paused, drafts safe, files queued", async () => {
    await rpc(amna, "pause_page", { p_page: amnaPage });
    const path = `${space}/${amnaPage}/paused.jpg`;
    const result = await amna.client.storage.from("book-media").upload(path, new Blob(["x"], { type: "image/jpeg" }), { contentType: "image/jpeg" });
    expect(result.error).not.toBeNull();
    await rpc(amna, "save_draft", { p_page: amnaPage, p_state: b64("s"), p_body: "keep me" });
    const empty = await rpc(amna, "resume_page", { p_page: amnaPage, p_update: null, p_body: null, p_base_version: 3 });
    expect(empty[0].status).toBe("draft_unpublished");
  });

  it.runIf(hardened)("a stored file cannot be replaced, moved or copied from a browser, nor recorded", async () => {
    const path = `${space}/${amnaPage}/photo.jpg`;
    const bucket = amna.client.storage.from("book-media");
    const other = new Blob([new Uint8Array([255, 216, 255, 224, 9, 9, 9])], { type: "image/jpeg" });
    expect((await bucket.upload(path, other, { contentType: "image/jpeg", upsert: true })).error).not.toBeNull();
    expect((await bucket.update(path, other, { contentType: "image/jpeg" })).error).not.toBeNull();
    expect((await bucket.move(path, `${space}/${amnaPage}/moved.jpg`)).error).not.toBeNull();
    expect((await bucket.copy(path, `${space}/${amnaPage}/copied.jpg`)).error).not.toBeNull();
    const stored = (await admin.storage.from("book-media").list(`${space}/${amnaPage}`)).data!.map((f) => f.name);
    expect(stored.sort()).toEqual(["photo.jpg", "unseen.jpg"]);
    // Read with the server key, which no download cache of this person can affect.
    const bytes = new Uint8Array(await (await admin.storage.from("book-media").download(path)).data!.arrayBuffer());
    expect(Array.from(bytes)).toEqual([255, 216, 255, 224, 1, 2, 3]);
    const record = await amna.client.rpc("add_page_note_or_media", {
      p_page: amnaPage, p_kind: "image", p_path: path, p_caption: null, p_mime: "image/jpeg", p_size: 7,
    });
    expect(record.error?.message).toContain("not allowed");
  });

  it.runIf(hardened)("resuming with different words keeps the draft; the same words publish", async () => {
    const page = (await amna.client.from("book_pages").select("version").eq("id", amnaPage).single()).data!;
    const resume = async (body: string) =>
      (await rpc(amna, "resume_page", { p_page: amnaPage, p_update: b64(body), p_body: body, p_base_version: page.version }))[0];
    expect((await resume("different words")).status).toBe("draft_unpublished");
    expect((await amna.client.from("page_drafts").select("body_text").eq("page_id", amnaPage)).data).toEqual([{ body_text: "keep me" }]);
    expect((await resume("keep me")).status).toBe("ok");
  });

  it.runIf(hardened)("a malformed path is refused without an error", async () => {
    const folder = `${space}/------------------------------------`;
    const image = new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" });
    expect((await admin.storage.from("book-media").upload(`${folder}/x.jpg`, image, { contentType: "image/jpeg" })).error).toBeNull();
    files.push(`${folder}/x.jpg`);
    const listed = await amna.client.storage.from("book-media").list(folder);
    expect(listed.error).toBeNull();
    expect(listed.data).toEqual([]);
  });

  it("a removed member loses access and stops receiving live updates", async () => {
    await rpc(amna, "remove_member", { p_space: space, p_username: sara.name });
    await wait(2000);
    expect((await sara.client.from("book_pages").select("*").eq("space_id", space)).data).toEqual([]);
    expect(await memories(sara)).toEqual([]);
    // Supabase's cache may still serve a file this person had already downloaded, so
    // access is checked with one they never fetched, and with listing and new links.
    expect((await sara.client.storage.from("book-media").download(`${space}/${amnaPage}/unseen.jpg`)).error).not.toBeNull();
    expect((await sara.client.storage.from("book-media").createSignedUrl(`${space}/${amnaPage}/photo.jpg`, 60)).error).not.toBeNull();
    expect((await sara.client.storage.from("book-media").list(`${space}/${amnaPage}`)).data ?? []).toEqual([]);
    const version = (await amna.client.from("book_pages").select("version, paused").eq("id", amnaPage).single()).data!;
    if (version.paused) {
      await rpc(amna, "resume_page", { p_page: amnaPage, p_update: b64("u"), p_body: "after removal", p_base_version: version.version });
    } else {
      await save(amna, amnaPage, "after removal", version.version);
    }
    // The author still hears it, so delivery is working; the removed member must not.
    expect(await hears(amna, "after removal")).toBe(true);
    await wait(4000);
    expect(sara.heard).not.toContain("after removal");
  }, 40000);

  // Last, because it deletes the test space.
  it.runIf(hardened)("deleting a space queues its files, including ones with no record", async () => {
    expect((await admin.from("shared_spaces").delete().eq("id", space)).error).toBeNull();
    const queued = (await admin.from("media_deletions").select("path").like("path", `${space}/%`)).data!.map((r) => r.path);
    expect(queued).toEqual(expect.arrayContaining([`${space}/${amnaPage}/photo.jpg`, `${space}/${amnaPage}/unseen.jpg`]));
  });
});
