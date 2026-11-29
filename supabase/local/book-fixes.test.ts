/** The three corrections, on local Postgres. */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAND_IN } from "./stand-in";

const A = "00000000-0000-4000-8000-00000000000a";
const db = new PGlite();
let space: string;
let page: string;

async function as(sql: string, params: unknown[] = []) {
  await db.exec(`reset role; select set_config('test.uid', '${A}', false); set role authenticated;`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec("reset role;");
  }
}
const call = async (expression: string, params: unknown[] = []) => (await as(`select ${expression} as r`, params))[0].r;

beforeAll(async () => {
  await db.exec(STAND_IN);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await db.query("insert into auth.users (id) values ($1)", [A]);
  await call("public.set_username('amna')");
  space = (await call("public.create_space('S')")) as string;
  const spread = await call("public.create_spread($1, '2026-11-29')", [space]);
  page = (await call("public.open_page($1)", [spread])) as string;
}, 120000);

afterAll(() => db.close());

describe("book corrections", () => {
  it("never discards an unpublished draft", async () => {
    await call("public.pause_page($1)", [page]);
    await call("public.save_draft($1, 'ZA==', 'only in the draft')", [page]);
    for (const args of ["null, null", "'ZA==', null", "null, 'x'"]) {
      expect(await as(`select * from public.resume_page($1, ${args}, 0)`, [page])).toEqual([{ status: "draft_unpublished", version: 0 }]);
    }
    expect(await as("select body_text from public.page_drafts")).toEqual([{ body_text: "only in the draft" }]);
    expect(await as("select paused from public.book_pages where id = $1", [page])).toEqual([{ paused: true }]);
    expect(await as("select * from public.resume_page($1, 'ZA==', 'different words', 0)", [page])).toEqual([{ status: "draft_unpublished", version: 0 }]);
    expect(await as("select * from public.resume_page($1, 'ZA==', 'only in the draft', 0)", [page])).toEqual([{ status: "ok", version: 1 }]);
    expect(await as("select body_text from public.book_pages where id = $1", [page])).toEqual([{ body_text: "only in the draft" }]);
  });

  it("reserves at most 20 files, never on a paused page, with server-chosen names", async () => {
    const reserve = (mime = "image/jpeg", size = 10) => call("public.reserve_page_upload($1, $2, $3)", [page, mime, size]) as Promise<string>;
    await expect(as("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [`${space}/${page}/direct.jpg`])).rejects.toThrow(/row-level security/);
    await call("public.pause_page($1)", [page]);
    await expect(reserve()).rejects.toThrow(/not allowed/);
    await as("select * from public.resume_page($1, null, null, 1)", [page]);
    await expect(reserve("text/html")).rejects.toThrow(/unsupported/);
    await expect(reserve("image/jpeg", 60_000_000)).rejects.toThrow(/unsupported/);
    const path = await reserve();
    expect(path).toMatch(new RegExp(`^${space}/${page}/[0-9a-f-]{36}\\.jpg$`));
    for (let i = 0; i < 19; i++) await reserve();
    await expect(reserve()).rejects.toThrow(/too many/);
    await expect(call("public.add_page_note_or_media($1, 'image', $2, null, 'image/jpeg', 1)", [page, path])).rejects.toThrow(/not allowed/);
  });

  it("refuses a malformed path without an error", async () => {
    await db.query("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [`${space}/------------------------------------/x`]);
    expect(await as("select name from storage.objects")).toEqual([]);
    await db.exec("delete from storage.objects");
  });

  it("queues unrecorded files when pages are deleted with their space, and again if reused", async () => {
    await db.exec("delete from public.media_deletions");
    await db.query("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [`${space}/${page}/orphan.jpg`]);
    await db.query("insert into public.media_deletions (path, deleted_at) values ($1, now())", [`${space}/${page}/orphan.jpg`]);
    await db.query("delete from public.shared_spaces where id = $1", [space]);
    const rows = (await db.query<{ f: string; pending: boolean }>("select split_part(path, '/', 3) f, deleted_at is null pending from public.media_deletions where path like '%orphan.jpg'")).rows;
    expect(rows).toEqual([{ f: "orphan.jpg", pending: true }]);
  });

  it("finds leftover files for the worker, and only the server may ask", async () => {
    await db.exec("delete from public.media_deletions; delete from storage.objects");
    await db.exec("insert into storage.objects (bucket_id, name, created_at) values ('book-media', 'a/b/old', now() - interval '2 hours'), ('book-media', 'a/b/new', now())");
    expect((await db.query("select public.queue_orphan_media() n")).rows).toEqual([{ n: 1 }]);
    await expect(call("public.queue_orphan_media()")).rejects.toThrow(/permission denied/);
  });
});
