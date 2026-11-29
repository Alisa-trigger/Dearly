// Observes the applied book rules on the real project with temporary accounts.
// Run: node --env-file=.env.local scripts/verify-book-fixes.mjs
// It deletes the accounts, spaces, files and queue rows it creates, and nothing else.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, options);
const users = [], spaces = [];
const bucket = (client) => client.storage.from("book-media");
const jpg = () => new Blob([new Uint8Array([255, 216, 255, 224, 1])], { type: "image/jpeg" });
const upload = (client, path, extra = {}) => bucket(client).upload(path, jpg(), { contentType: "image/jpeg", ...extra });
const report = (name, ok, detail = "") => console.log(`${ok ? "PASS " : "ISSUE"} ${name}${detail ? ` | ${detail}` : ""}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function person() {
  const email = `rls-test-${randomUUID()}@example.com`, password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  users.push(created.data.user.id);
  const client = createClient(url, key, options);
  await client.auth.signInWithPassword({ email, password });
  await client.rpc("set_username", { p_username: `vf_${randomUUID().replaceAll("-", "").slice(0, 12)}` });
  return client;
}
async function book(client) {
  const space = (await client.rpc("create_space", { p_name: "verify" })).data;
  spaces.push(space);
  const spread = (await client.rpc("create_spread", { p_space: space, p_date: "2026-11-29" })).data;
  const page = (await client.rpc("open_page", { p_spread: spread })).data;
  return { space, spread, page, folder: `${space}/${page}` };
}
const stored = async (folder) => (await bucket(admin).list(folder, { limit: 1000 })).data?.map((o) => o.name) ?? [];
const queued = async (folder) => (await admin.from("media_deletions").select("path, deleted_at").like("path", `${folder}/%`)).data ?? [];
const b64 = (t) => Buffer.from(t).toString("base64");

try {
  const a = await person();

  // Drafts and resume
  const one = await book(a);
  await a.rpc("pause_page", { p_page: one.page });
  await a.rpc("save_draft", { p_page: one.page, p_state: b64("s"), p_body: "draft from the phone" });
  const empty = (await a.rpc("resume_page", { p_page: one.page, p_update: null, p_body: null, p_base_version: 0 })).data[0];
  report("resume with nothing keeps the draft", empty.status === "draft_unpublished", empty.status);
  const bad = await a.rpc("resume_page", { p_page: one.page, p_update: "!!not-base64!!", p_body: "x", p_base_version: 0 });
  const after = (await a.from("page_drafts").select("body_text").eq("page_id", one.page)).data;
  const paused = (await a.from("book_pages").select("paused").eq("id", one.page).single()).data.paused;
  report("a failed publish rolls back completely", Boolean(bad.error) && after.length === 1 && paused === true);
  const stale = (await a.rpc("resume_page", { p_page: one.page, p_update: b64("u"), p_body: "x", p_base_version: 7 })).data[0];
  report("resume checks the version", stale.status === "stale", stale.status);

  // Uploads while paused
  const p1 = await upload(a, `${one.folder}/paused.jpg`);
  const p2 = await upload(a, `${one.folder}/paused-upsert.jpg`, { upsert: true });
  const p3 = await bucket(a).createSignedUploadUrl(`${one.folder}/paused-signed.jpg`);
  report("paused page refuses upload, upsert and signed upload link", Boolean(p1.error && p2.error && p3.error), `stored: ${(await stored(one.folder)).length}`);

  // Resume with text that differs from the draft
  const other = (await a.rpc("resume_page", { p_page: one.page, p_update: b64("u"), p_body: "older text from the laptop", p_base_version: 0 })).data[0];
  const left = (await a.from("page_drafts").select("page_id").eq("page_id", one.page)).data.length;
  report("resume cannot replace a newer draft with different text", other.status !== "ok" && left === 1, `answered ${other.status}, drafts left ${left}`);

  // Overwrite rules
  const first = await upload(a, `${one.folder}/photo.jpg`);
  const again = await upload(a, `${one.folder}/photo.jpg`, { upsert: true });
  report("no overwriting an existing file", !first.error && Boolean(again.error), again.error?.message ?? "overwritten");
  await a.rpc("pause_page", { p_page: one.page });
  const move = await bucket(a).move(`${one.folder}/photo.jpg`, `${one.folder}/moved.jpg`);
  const copy = await bucket(a).copy(`${one.folder}/photo.jpg`, `${one.folder}/copied.jpg`);
  report("paused page refuses move and copy", Boolean(move.error && copy.error));
  await a.rpc("resume_page", { p_page: one.page, p_update: null, p_body: null, p_base_version: 1 });

  // The 20-file limit
  const two = await book(a);
  const burst = await Promise.all(Array.from({ length: 40 }, (_, i) => upload(a, `${two.folder}/f${i}.jpg`)));
  const kept = (await stored(two.folder)).length;
  report("20-file limit holds for 40 simultaneous uploads", kept <= 20, `accepted ${burst.filter((r) => !r.error).length}, stored ${kept}`);
  const three = await book(a);
  for (let i = 0; i < 20; i++) await upload(a, `${three.folder}/s${i}.jpg`);
  const extra = await upload(a, `${three.folder}/s20.jpg`);
  report("20-file limit holds one at a time", Boolean(extra.error), `stored ${(await stored(three.folder)).length}`);
  const notes = await Promise.all(Array.from({ length: 30 }, () => a.rpc("add_page_note_or_media", { p_page: three.page, p_kind: "note", p_path: null, p_caption: "n", p_mime: null, p_size: 0 })));
  const records = (await a.from("page_media").select("id").eq("page_id", three.page)).data.length;
  report("20-record limit holds for 30 simultaneous records", records <= 20, `records ${records}, refused ${notes.filter((r) => r.error).length}`);

  // Bad paths
  const weird = `${two.space}/------------------------------------/x.jpg`;
  const w1 = await upload(a, weird);
  const w2 = await bucket(a).download(weird);
  const texts = [w1.error?.message, w2.error?.message, w2.error?.originalError?.status].join(" ");
  report("a malformed path is refused cleanly", Boolean(w1.error && w2.error) && !/uuid|syntax|Database|500/i.test(texts), String(w1.error?.message).slice(0, 70));

  // Removing a page
  const four = await book(a);
  await upload(a, `${four.folder}/recorded.jpg`);
  await upload(a, `${four.folder}/orphan.jpg`);
  await a.rpc("add_page_note_or_media", { p_page: four.page, p_kind: "image", p_path: `${four.folder}/recorded.jpg`, p_caption: null, p_mime: "image/jpeg", p_size: 5 });
  report("page removal succeeds", (await a.rpc("remove_page", { p_page: four.page })).data === "ok");
  const rows = await queued(four.folder);
  report("removal queues recorded and unrecorded files", rows.length === 2, `queued ${rows.length}`);
  await wait(20_000);
  const stillThere = await stored(four.folder);
  const processed = (await queued(four.folder)).filter((r) => r.deleted_at).length;
  report("queued files are actually deleted", stillThere.length === 0, `after 20 s: ${stillThere.length} files still stored, ${processed} marked deleted`);
  const afterRemoval = await upload(a, `${four.folder}/late.jpg`);
  report("a removed page refuses uploads", Boolean(afterRemoval.error));

  // Deleting a space
  const five = await book(a);
  await upload(a, `${five.folder}/orphan.jpg`);
  await admin.from("shared_spaces").delete().eq("id", five.space);
  const pages = (await admin.from("book_pages").select("id").eq("id", five.page)).data.length;
  const q5 = await queued(five.folder);
  report("space deletion queues unrecorded files", q5.length === 1, `page rows left ${pages}, queued ${q5.length}, files still stored ${(await stored(five.folder)).length}`);
} catch (error) {
  report(`script error: ${error.message}`, false);
} finally {
  // Remove only what this run created.
  for (const space of spaces) {
    const folders = (await bucket(admin).list(space)).data ?? [];
    for (const folder of folders) {
      const names = await stored(`${space}/${folder.name}`);
      if (names.length) await bucket(admin).remove(names.map((n) => `${space}/${folder.name}/${n}`));
    }
    await admin.from("shared_spaces").delete().eq("id", space);
    await admin.from("media_deletions").delete().like("path", `${space}/%`);
  }
  for (const id of users) await admin.auth.admin.deleteUser(id);
  console.log("cleanup done");
}
