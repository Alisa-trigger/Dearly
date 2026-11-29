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
const upload = (file: string) => as("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [`${space}/${page}/${file}`]);
const queued = async () => (await db.query<{ path: string }>("select path from public.media_deletions order by path")).rows.map((r) => r.path.split("/")[2]);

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
    expect(await as("select * from public.resume_page($1, 'ZA==', 'only in the draft', 0)", [page])).toEqual([{ status: "ok", version: 1 }]);
    expect(await as("select body_text from public.book_pages where id = $1", [page])).toEqual([{ body_text: "only in the draft" }]);
  });

  it("refuses uploads to a paused page, bad names and more than 20 files", async () => {
    await upload("a.jpg");
    await call("public.pause_page($1)", [page]);
    await expect(upload("while-paused.jpg")).rejects.toThrow(/row-level security/);
    await as("select * from public.resume_page($1, null, null, 1)", [page]);
    await expect(upload("..")).rejects.toThrow(/row-level security/);
    await expect(upload("bad name.jpg")).rejects.toThrow(/row-level security/);
    for (let i = 0; i < 19; i++) await upload(`f${i}.jpg`);
    await expect(upload("one-too-many.jpg")).rejects.toThrow(/row-level security/);
  });

  it("queues every file of a removed page, recorded or not, and hides the queue", async () => {
    await call("public.add_page_note_or_media($1, 'image', $2, null, 'image/jpeg', 1)", [page, `${space}/${page}/a.jpg`]);
    expect(await call("public.remove_page($1)", [page])).toBe("ok");
    const files = await queued();
    expect(files).toHaveLength(20);
    expect(files).toContain("a.jpg");
    expect(files).toContain("f3.jpg");
    await expect(as("select * from public.media_deletions")).rejects.toThrow(/permission denied/);
  });
});
