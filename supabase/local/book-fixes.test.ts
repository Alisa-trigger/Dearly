/** The draft correction, on local Postgres. File corrections are in the media tests. */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrationFiles, migrationSql } from "./schema";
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
  for (const file of migrationFiles()) {
    await db.exec(migrationSql(file));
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
});
