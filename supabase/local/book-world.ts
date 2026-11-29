/**
 * A small local world for the file tests: Amna owns a space, Sara joined without
 * history, Zain is an outsider, and each member has a page on a shared spread.
 */
import { PGlite } from "@electric-sql/pglite";
import { migrationFiles, migrationSql } from "./schema";
import { STAND_IN } from "./stand-in";

export const AMNA = "00000000-0000-4000-8000-00000000000a";
export const SARA = "00000000-0000-4000-8000-00000000000b";
export const ZAIN = "00000000-0000-4000-8000-00000000000c";
export const b64 = (text: string) => Buffer.from(text).toString("base64");

export async function bookWorld(files: string[] = migrationFiles()) {
  const db = new PGlite();
  await db.exec(STAND_IN);
  for (const file of files) await db.exec(migrationSql(file));

  async function as(user: string | null, sql: string, params: unknown[] = []) {
    await db.exec(`reset role; select set_config('test.uid', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
    try {
      return (await db.query<Record<string, unknown>>(sql, params)).rows;
    } finally {
      await db.exec("reset role;");
    }
  }
  const call = async (user: string, expression: string, params: unknown[] = []) =>
    (await as(user, `select ${expression} as r`, params))[0].r as string;

  for (const [user, name] of [[AMNA, "amna"], [SARA, "sara"], [ZAIN, "zain"]]) {
    await db.query("insert into auth.users (id) values ($1)", [user]);
    await call(user, "public.set_username($1)", [name]);
  }
  const space = await call(AMNA, "public.create_space('Book')");
  const earlySpread = await call(AMNA, "public.create_spread($1, '2026-03-01')", [space]);
  const earlyPage = await call(AMNA, "public.open_page($1)", [earlySpread]);
  await db.query("update public.book_spreads set created_at = now() - interval '2 days'");
  await call(AMNA, "public.send_invitation($1, 'sara', false)", [space]);
  const invite = (await as(SARA, "select id from public.list_my_invitations()"))[0].id;
  await call(SARA, "public.respond_invitation($1, true)", [invite]);

  /** A fresh spread with Amna's page and Sara's page. */
  async function newSpread() {
    const spread = await call(AMNA, "public.create_spread($1, '2026-11-29')", [space]);
    return {
      spread,
      amnaPage: await call(AMNA, "public.open_page($1)", [spread]),
      saraPage: await call(SARA, "public.open_page($1)", [spread]),
    };
  }

  const path = (page: string, file: string) => `${space}/${page}/${file}`;
  /** Puts a file in Storage the way the server does, bypassing browser rules. */
  const store = async (name: string) => {
    await db.query("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [name]);
    return name;
  };
  /** Tries to upload as a signed-in browser, or a signed-out one. */
  const upload = (user: string | null, name: string) =>
    as(user, "insert into storage.objects (bucket_id, name) values ('book-media', $1)", [name]);
  const canRead = async (user: string | null, name: string) =>
    (await as(user, "select 1 from storage.objects where name = $1", [name])).length === 1;
  const queued = async () =>
    (await db.query<{ path: string }>("select path from public.media_deletions where deleted_at is null order by path")).rows.map((r) => r.path);

  return { db, as, call, space, earlySpread, earlyPage, newSpread, path, store, upload, canRead, queued };
}

export type BookWorld = Awaited<ReturnType<typeof bookWorld>>;
