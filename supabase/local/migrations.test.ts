/**
 * Runs the real migrations on an in-process Postgres with a minimal stand-in for
 * Supabase's auth schema and roles. A pre-check, not a replacement for test:rls.
 */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const db = new PGlite();

const STAND_IN = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable
    as $f$ select nullif(current_setting('test.uid', true), '')::uuid $f$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Supabase grants broad table rights by default; the migrations must revoke them.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`;

async function as(user: string | null, sql: string) {
  await db.exec(`reset role; select set_config('test.uid', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
  try {
    return await db.query<Record<string, unknown>>(sql);
  } finally {
    await db.exec("reset role;");
  }
}

let entry: string;

beforeAll(async () => {
  await db.exec(STAND_IN);
  const files = readdirSync("supabase/migrations").sort();
  await db.exec(readFileSync(`supabase/migrations/${files[0]}`, "utf8"));
  // A account that existed before the diary migration.
  await db.query("insert into auth.users (id) values ($1)", [A]);
  for (const file of files.slice(1)) await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  await db.query("insert into auth.users (id) values ($1)", [B]);
  const created = await as(A, "insert into public.diary_entries (body_text) values ('secret of A') returning id");
  entry = created.rows[0].id as string;
}, 120000);

afterAll(() => db.close());

describe("diary migration and RLS (local Postgres)", () => {
  it("gives existing and new accounts one diary each", async () => {
    const result = await db.query("select owner_id from public.diaries order by owner_id");
    expect(result.rows).toEqual([{ owner_id: A }, { owner_id: B }]);
  });

  it("lets the owner read and update, with owner and diary set by the database", async () => {
    const read = await as(A, "select owner_id, diary_id from public.diary_entries");
    expect(read.rows).toHaveLength(1);
    expect(read.rows[0].owner_id).toBe(A);
    const updated = await as(A, "update public.diary_entries set title = 'mine' returning id");
    expect(updated.rows).toHaveLength(1);
  });

  it("SELECT: another user sees nothing, even by id", async () => {
    expect((await as(B, `select * from public.diary_entries where id = '${entry}'`)).rows).toEqual([]);
    expect((await as(B, `select * from public.diaries where owner_id = '${A}'`)).rows).toEqual([]);
  });

  it("INSERT: nobody can write as, or into the diary of, someone else", async () => {
    await expect(as(B, `insert into public.diary_entries (body_text, owner_id) values ('x', '${A}')`)).rejects.toThrow();
    await expect(as(B, `insert into public.diary_entries (body_text, diary_id) values ('x', gen_random_uuid())`)).rejects.toThrow();
  });

  it("UPDATE: another user changes nothing, and ownership cannot be moved", async () => {
    expect((await as(B, `update public.diary_entries set body_text = 'hacked' where id = '${entry}' returning id`)).rows).toEqual([]);
    await expect(as(A, `update public.diary_entries set owner_id = '${B}'`)).rejects.toThrow();
  });

  it("DELETE: another user removes nothing", async () => {
    expect((await as(B, `delete from public.diary_entries where id = '${entry}' returning id`)).rows).toEqual([]);
    const still = await db.query("select body_text from public.diary_entries where id = $1", [entry]);
    expect(still.rows).toEqual([{ body_text: "secret of A" }]);
  });

  it("signed-out visitors are refused every operation", async () => {
    for (const sql of [
      "select * from public.diary_entries",
      "insert into public.diary_entries (body_text) values ('x')",
      "update public.diary_entries set title = 'x'",
      "delete from public.diary_entries",
    ]) {
      await expect(as(null, sql)).rejects.toThrow(/permission denied/);
    }
  });

  it("rejects empty and oversized entries", async () => {
    await expect(as(A, "insert into public.diary_entries (body_text) values ('')")).rejects.toThrow();
    await expect(as(A, "insert into public.diary_entries (body_text) values (repeat('x', 50001))")).rejects.toThrow();
  });

  it("owner can delete, and removing the account removes entries", async () => {
    expect((await as(A, `delete from public.diary_entries where id = '${entry}' returning id`)).rows).toHaveLength(1);
    await as(B, "insert into public.diary_entries (body_text) values ('b')");
    await db.query("delete from auth.users where id = $1", [B]);
    expect((await db.query("select * from public.diary_entries")).rows).toEqual([]);
  });
});
