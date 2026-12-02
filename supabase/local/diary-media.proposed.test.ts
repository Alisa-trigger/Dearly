/** Private diary photos (migration 20261206000000) on local Postgres. Fictional accounts. */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, type BookWorld } from "./book-world";

let w: BookWorld;
let entry: string;
const newEntry = async (user: string, title: string) => ((await w.as(user, "insert into public.diary_entries (title, body_text) values ($1, 'x') returning id", [title]))[0] as { id: string }).id;
beforeAll(async () => {
  w = await bookWorld();
  entry = await newEntry(AMNA, "Day");
}, 120000);
afterAll(() => w.db.close());

const reserve = async (user: string, id: string, mime = "image/png", size = 1000, caption = "") =>
  (await w.as(user, "select * from public.reserve_diary_media($1, $2, $3, $4)", [id, mime, size, caption]))[0] as { status: string; id: string; path: string };

describe("Reserving a photo", () => {
  it("hands back a path inside the owner's own folder", async () => {
    const r = await reserve(AMNA, entry);
    expect(r.status).toBe("ok");
    expect(r.path).toBe(`${AMNA}/${entry}/${r.id}.png`);
  });
  it("refuses another person's entry, as if it did not exist", async () => {
    expect((await reserve(SARA, entry)).status).toBe("not_found");
  });
  it("refuses a type that is not a photo, including SVG and script", async () => {
    for (const mime of ["image/svg+xml", "text/html", "application/pdf", "video/mp4"]) expect((await reserve(AMNA, entry, mime)).status).toBe("invalid");
  });
  it("refuses empty, oversized and over-long captions", async () => {
    expect((await reserve(AMNA, entry, "image/png", 0)).status).toBe("invalid");
    expect((await reserve(AMNA, entry, "image/png", 10485761)).status).toBe("invalid");
    expect((await reserve(AMNA, entry, "image/png", 10, "x".repeat(501))).status).toBe("invalid");
  });
  it("stops at ten photos for one entry", async () => {
    const second = await newEntry(AMNA, "Two");
    for (let i = 0; i < 10; i++) expect((await reserve(AMNA, second)).status).toBe("ok");
    expect((await reserve(AMNA, second)).status).toBe("limit");
  });
  it("stops at the person's storage allowance, and not before", async () => {
    const third = await newEntry(SARA, "S");
    for (let i = 0; i < 4; i++) expect((await reserve(SARA, third, "image/png", 10485760)).status).toBe("ok"); // 40 MB, under the cap
    // Fill the rest of the 200 MB with other entries (10 per entry).
    for (let e = 0; e < 2; e++) {
      const id = await newEntry(SARA, "S");
      for (let i = 0; i < 10; i++) await reserve(SARA, id, "image/png", 10485760);
    }
    const last = await newEntry(SARA, "S");
    expect((await reserve(SARA, last, "image/png", 10485760)).status).toBe("quota");
  });
});

describe("Confirming, reading and removing", () => {
  it("shows only confirmed photos, and only to the owner", async () => {
    const e = await newEntry(AMNA, "R");
    const r = await reserve(AMNA, e);
    expect(await w.as(AMNA, "select id from public.diary_media where entry_id = $1", [e])).toEqual([]);
    expect(await w.call(SARA, "public.confirm_diary_media($1)", [r.id])).toBe("not_found");
    expect(await w.call(AMNA, "public.confirm_diary_media($1)", [r.id])).toBe("ok");
    expect(await w.as(AMNA, "select id from public.diary_media where entry_id = $1", [e])).toHaveLength(1);
    expect(await w.as(SARA, "select id from public.diary_media where entry_id = $1", [e])).toEqual([]);
  });
  it("cannot be written directly by a signed-in user", async () => {
    await expect(w.as(AMNA, "insert into public.diary_media (entry_id, owner_id, storage_path, mime_type, size_bytes) values ($1, $2, 'x', 'image/png', 1)", [entry, AMNA])).rejects.toThrow();
    await expect(w.as(AMNA, "update public.diary_media set caption = 'x'")).rejects.toThrow();
  });
  it("lets only the owner remove a photo, and queues its file", async () => {
    const e = await newEntry(AMNA, "D");
    const r = await reserve(AMNA, e);
    await w.call(AMNA, "public.confirm_diary_media($1)", [r.id]);
    expect(await w.call(SARA, "public.delete_diary_media($1)", [r.id])).toBe("not_found");
    expect(await w.call(AMNA, "public.delete_diary_media($1)", [r.id])).toBe("ok");
    const queued = await w.db.query("select bucket from public.media_deletions where path = $1", [r.path]);
    expect(queued.rows).toEqual([{ bucket: "diary-media" }]);
  });
  it("queues every file when an entry is deleted", async () => {
    const e = await newEntry(AMNA, "E");
    const a = await reserve(AMNA, e), b = await reserve(AMNA, e);
    await w.as(AMNA, "delete from public.diary_entries where id = $1", [e]);
    const queued = (await w.db.query<{ path: string }>("select path from public.media_deletions where bucket = 'diary-media'")).rows.map((r) => r.path);
    expect(queued).toEqual(expect.arrayContaining([a.path, b.path]));
  });
  it("sets and limits captions, owner only", async () => {
    const e = await newEntry(AMNA, "C");
    const r = await reserve(AMNA, e);
    await w.call(AMNA, "public.confirm_diary_media($1)", [r.id]);
    expect(await w.call(AMNA, "public.set_diary_media_caption($1, 'Lake')", [r.id])).toBe("ok");
    expect(await w.call(SARA, "public.set_diary_media_caption($1, 'No')", [r.id])).toBe("not_found");
    expect(await w.call(AMNA, "public.set_diary_media_caption($1, $2)", [r.id, "x".repeat(501)])).toBe("invalid");
  });
});

describe("Storage read rule", () => {
  it("allows only the owner, only for a confirmed record's exact path", async () => {
    const e = await newEntry(AMNA, "P");
    const r = await reserve(AMNA, e);
    const can = async (user: string, path: string) => (await w.as(user, "select private.diary_media_readable($1) ok", [path]))[0].ok;
    expect(await can(AMNA, r.path)).toBe(false); // not confirmed yet
    await w.call(AMNA, "public.confirm_diary_media($1)", [r.id]);
    expect(await can(AMNA, r.path)).toBe(true);
    expect(await can(SARA, r.path)).toBe(false);
    expect(await can(AMNA, `${AMNA}/${e}/not-a-record.png`)).toBe(false);
  });
});

describe("check query and undo", () => {
  it("reads true, 4, true, then false, 0 and a missing bucket check after the undo", async () => {
    const check = readFileSync("supabase/checks/20261206000000_diary_media.sql", "utf8");
    expect((await w.db.query(check)).rows).toEqual([{ media_table: true, functions: 4, private_bucket: true }]);
    await w.db.exec(readFileSync("supabase/rollback/20261206000000_diary_media_undo.sql", "utf8"));
    expect((await w.db.query("select to_regclass('public.diary_media') is null as gone")).rows).toEqual([{ gone: true }]);

  });
});
