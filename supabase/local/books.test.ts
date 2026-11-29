/** Our Diary permissions, writing rules, history, consent and files on local Postgres. */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAND_IN } from "./stand-in";

const id = (n: string) => `00000000-0000-4000-8000-00000000000${n}`;
const [AMNA, SARA, ZAIN, LATE] = ["a", "b", "c", "d"].map(id);
const db = new PGlite();
const b64 = (text: string) => Buffer.from(text).toString("base64");

async function as(user: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`reset role; select set_config('test.uid', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
  try {
    return (await db.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await db.exec("reset role;");
  }
}
const call = async (user: string, expression: string, params: unknown[] = []) =>
  (await as(user, `select ${expression} as r`, params))[0].r;
const save = async (user: string, page: string, body: string, base: number) =>
  (await as(user, "select * from public.save_page($1, $2, $3, $4)", [page, b64(body), body, base]))[0];
const rows = (user: string, table: string) => as(user, `select * from public.${table}`);
const memories = async (user: string, space: string) =>
  (await as(user, "select author_username, body_text from public.list_shared_memories($1) order by author_username", [space]));

let space: string;
let early: string;
let spread: string;
let amnaPage: string;
let saraPage: string;
let earlyPage: string;

async function join(user: string, name: string, history: boolean) {
  await call(AMNA, "public.send_invitation($1, $2, $3)", [space, name, history]);
  const invite = (await as(user, "select id from public.list_my_invitations() where status = 'pending'"))[0].id;
  expect(await call(user, "public.respond_invitation($1, true)", [invite])).toBe("ok");
}

beforeAll(async () => {
  await db.exec(STAND_IN);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  for (const user of [AMNA, SARA, ZAIN, LATE]) await db.query("insert into auth.users (id) values ($1)", [user]);
  for (const [user, name] of [[AMNA, "amna"], [SARA, "sara"], [ZAIN, "zain"], [LATE, "late"]]) {
    await call(user, "public.set_username($1)", [name]);
  }
  space = (await call(AMNA, "public.create_space('Me and Sara')")) as string;
  // Written before anyone else joined.
  early = (await call(AMNA, "public.create_spread($1, '2026-03-01')", [space])) as string;
  earlyPage = (await call(AMNA, "public.open_page($1)", [early])) as string;
  await save(AMNA, earlyPage, "before Sara joined", 0);
  await call(AMNA, "public.add_to_memories($1)", [earlyPage]);
  await db.query("update public.book_spreads set created_at = now() - interval '2 days'");
  await join(SARA, "sara", false);
  spread = (await call(AMNA, "public.create_spread($1, '2026-11-29', 'Monal')", [space])) as string;
  amnaPage = (await call(AMNA, "public.open_page($1)", [spread])) as string;
  saraPage = (await call(SARA, "public.open_page($1)", [spread])) as string;
}, 120000);

afterAll(() => db.close());

describe("two pages", () => {
  it("gives each writer their own page, once", async () => {
    expect(amnaPage).not.toBe(saraPage);
    expect(await call(SARA, "public.open_page($1)", [spread])).toBe(saraPage);
    expect((await rows(AMNA, "books")).length).toBe(1);
  });

  it("lets only the author write, through functions, never directly", async () => {
    expect(await save(AMNA, amnaPage, "Amna writes", 0)).toEqual({ status: "ok", version: 1 });
    expect(await save(SARA, saraPage, "Sara writes", 0)).toEqual({ status: "ok", version: 1 });
    expect(await save(SARA, amnaPage, "hacked", 1)).toEqual({ status: "not_allowed", version: null });
    expect(await call(SARA, "public.pause_page($1)", [amnaPage])).toBe("not_allowed");
    expect(await call(SARA, "public.add_to_memories($1)", [amnaPage])).toBe("not_allowed");
    expect(await call(SARA, "public.remove_page($1)", [amnaPage])).toBe("not_found");
    for (const sql of [
      "update public.book_pages set body_text = 'x'",
      "delete from public.book_pages",
      "insert into public.page_updates (page_id, spread_id, space_id, seq, update_data) select id, spread_id, space_id, 99, '\\x00' from public.book_pages limit 1",
      "insert into public.memory_consents (page_id, user_id, consented_version) select id, author_id, 1 from public.book_pages limit 1",
      "update public.page_presence set typing = true",
    ]) {
      await expect(as(SARA, sql)).rejects.toThrow(/permission denied/);
    }
    expect((await as(SARA, "select body_text from public.book_pages where id = $1", [amnaPage]))[0].body_text).toBe("Amna writes");
  });

  it("never overwrites: an out-of-date save is refused", async () => {
    expect(await save(AMNA, amnaPage, "from another device", 0)).toEqual({ status: "stale", version: 1 });
    expect(await save(AMNA, amnaPage, "Amna writes more", 1)).toEqual({ status: "ok", version: 2 });
    expect((await rows(SARA, "page_updates")).filter((u) => u.page_id === amnaPage).map((u) => u.seq)).toEqual([1, 2]);
  });

  it("compacts stored changes without losing the state", async () => {
    expect(await call(AMNA, "public.compact_page($1, $2, 2)", [amnaPage, b64("state")])).toBe("ok");
    expect((await rows(AMNA, "page_updates")).filter((u) => u.page_id === amnaPage)).toEqual([]);
    expect(await call(AMNA, "public.compact_page($1, $2, 9)", [amnaPage, b64("state")])).toBe("ignored");
  });

  it("shows nothing to outsiders or signed-out visitors", async () => {
    for (const table of ["books", "book_spreads", "book_pages", "page_updates", "page_revisions", "page_presence", "page_media"]) {
      expect(await rows(ZAIN, table)).toEqual([]);
      await expect(as(null, `select * from public.${table}`)).rejects.toThrow(/permission denied/);
    }
    expect(await call(ZAIN, "public.open_page($1)", [spread])).toBeNull();
    expect(await save(ZAIN, amnaPage, "x", 2)).toMatchObject({ status: "not_allowed" });
    await expect(call(ZAIN, "public.create_spread($1, '2026-01-01')", [space])).rejects.toThrow(/not allowed/);
  });
});

describe("history access", () => {
  it("hides earlier spreads from a member without history, even by id", async () => {
    expect((await rows(SARA, "book_spreads")).map((s) => s.id)).toEqual([spread]);
    for (const table of ["book_pages", "page_updates", "page_revisions"]) {
      expect(await as(SARA, `select * from public.${table} where spread_id = $1`, [early])).toEqual([]);
    }
    expect(await call(SARA, "public.open_page($1)", [early])).toBeNull();
    expect(await call(SARA, "public.set_presence($1, true)", [early])).toBe("not_allowed");
    expect((await memories(SARA, space)).map((m) => m.body_text)).not.toContain("before Sara joined");
    expect((await memories(AMNA, space)).map((m) => m.body_text)).toContain("before Sara joined");
  });

  it("shows them to a member invited with the whole book", async () => {
    await join(LATE, "late", true);
    expect(await rows(LATE, "book_spreads")).toHaveLength(2);
    expect((await memories(LATE, space)).map((m) => m.body_text)).toContain("before Sara joined");
  });
});

describe("pause, history and presence", () => {
  it("pauses one page only, keeps the draft private and publishes on resume", async () => {
    expect(await call(AMNA, "public.pause_page($1)", [amnaPage])).toBe("ok");
    expect(await save(AMNA, amnaPage, "not live", 2)).toMatchObject({ status: "paused" });
    expect(await call(AMNA, "public.save_draft($1, $2, 'secret draft')", [amnaPage, b64("d")])).toBe("ok");
    expect(await rows(SARA, "page_drafts")).toEqual([]);
    expect((await as(SARA, "select paused, body_text from public.book_pages where id = $1", [amnaPage]))[0]).toEqual({ paused: true, body_text: "Amna writes more" });
    // The other page carries on.
    expect(await save(SARA, saraPage, "Sara keeps writing", 1)).toMatchObject({ status: "ok" });

    const stale = await as(AMNA, "select * from public.resume_page($1, $2, 'secret draft', 0)", [amnaPage, b64("u")]);
    expect(stale[0]).toMatchObject({ status: "stale" });
    expect(await rows(AMNA, "page_drafts")).toHaveLength(1);
    const resumed = await as(AMNA, "select * from public.resume_page($1, $2, 'secret draft', 2)", [amnaPage, b64("u")]);
    expect(resumed[0]).toEqual({ status: "ok", version: 3 });
    expect(await rows(AMNA, "page_drafts")).toEqual([]);
    expect((await as(SARA, "select paused, body_text from public.book_pages where id = $1", [amnaPage]))[0]).toEqual({ paused: false, body_text: "secret draft" });
  });

  it("keeps earlier text when a new writing session starts, visible to both", async () => {
    await db.query("update public.book_pages set updated_at = now() - interval '10 minutes' where id = $1", [saraPage]);
    await save(SARA, saraPage, "Sara rewrote this", 2);
    const history = await as(AMNA, "select body_text from public.page_revisions where page_id = $1", [saraPage]);
    expect(history).toEqual([{ body_text: "Sara keeps writing" }]);
    expect((await rows(ZAIN, "page_revisions")).length).toBe(0);
  });

  it("marks a page edited once a newer spread exists", async () => {
    const page = () => as(AMNA, "select edited_at from public.book_pages where id = $1", [amnaPage]);
    expect((await page())[0].edited_at).toBeNull();
    await call(AMNA, "public.create_spread($1, '2026-11-30')", [space]);
    await save(AMNA, amnaPage, "later change", 3);
    expect((await page())[0].edited_at).not.toBeNull();
  });

  it("records presence only for people who can read the spread", async () => {
    expect(await call(SARA, "public.set_presence($1, true)", [spread])).toBe("ok");
    expect(await call(ZAIN, "public.set_presence($1, true)", [spread])).toBe("not_allowed");
    expect(await rows(AMNA, "page_presence")).toMatchObject([{ user_id: SARA, typing: true }]);
  });
});

describe("Add to memories", () => {
  const sees = async (text: string) => (await memories(SARA, space)).some((m) => m.body_text === text);

  it("shares nothing with the companion until the author says so", async () => {
    expect(await sees("later change")).toBe(false);
    expect(await call(AMNA, "public.add_to_memories($1)", [amnaPage])).toBe("ok");
    expect(await sees("later change")).toBe(true);
    expect((await memories(SARA, space)).map((m) => m.body_text)).not.toContain("Sara rewrote this");
    expect(await rows(SARA, "memory_consents")).toEqual([]);
  });

  it("suspends permission when the page changes, until it is given again", async () => {
    await save(AMNA, amnaPage, "changed after consent", 4);
    expect(await sees("changed after consent")).toBe(false);
    expect(await sees("later change")).toBe(false);
    expect(await rows(AMNA, "memory_consents")).toEqual(expect.arrayContaining([expect.objectContaining({ page_id: amnaPage, status: "needs_update" })]));
    await call(AMNA, "public.add_to_memories($1)", [amnaPage]);
    expect(await sees("changed after consent")).toBe(true);
  });

  it("withdraws at once, and only the author can", async () => {
    expect(await call(SARA, "public.remove_from_memories($1)", [amnaPage])).toBe("not_found");
    expect(await call(AMNA, "public.remove_from_memories($1)", [amnaPage])).toBe("ok");
    expect(await sees("changed after consent")).toBe(false);
    await call(AMNA, "public.add_to_memories($1)", [amnaPage]);
  });

  it("never includes private diary text, and nothing for outsiders", async () => {
    await as(AMNA, "insert into public.diary_entries (body_text) values ('PRIVATE DIARY SECRET')");
    expect(JSON.stringify(await memories(SARA, space))).not.toContain("PRIVATE DIARY SECRET");
    expect(await memories(ZAIN, space)).toEqual([]);
  });
});

describe("files and notes", () => {
  it("accepts only the author's own page folder", async () => {
    const path = `${space}/${amnaPage}/photo.jpg`;
    const add = (user: string, page: string, p: string) =>
      as(user, "select public.add_page_note_or_media($1, 'image', $2, 'x', 'image/jpeg', 10)", [page, p]);
    await expect(add(SARA, amnaPage, path)).rejects.toThrow(/not allowed/);
    await expect(add(AMNA, amnaPage, `${space}/${saraPage}/photo.jpg`)).rejects.toThrow(/invalid path/);
    await expect(add(AMNA, amnaPage, `${space}/${amnaPage}/../x.jpg`)).rejects.toThrow(/invalid path/);
    await add(AMNA, amnaPage, path);
    expect(await rows(SARA, "page_media")).toHaveLength(1);

    const upload = (user: string, name: string) =>
      as(user, "insert into storage.objects (bucket_id, name) values ('book-media', $1)", [name]);
    await expect(upload(SARA, path)).rejects.toThrow(/row-level security/);
    await expect(upload(ZAIN, path)).rejects.toThrow(/row-level security/);
    await expect(upload(AMNA, "nonsense")).rejects.toThrow(/row-level security/);
    await upload(AMNA, path);
    const visible = async (user: string) => (await as(user, "select * from storage.objects where name = $1", [path])).length;
    expect([await visible(SARA), await visible(ZAIN)]).toEqual([1, 0]);
  });
});

describe("removal, leaving and deletion", () => {
  it("ends all access for a removed member", async () => {
    await call(AMNA, "public.remove_member($1, 'sara')", [space]);
    for (const table of ["book_spreads", "book_pages", "page_updates", "page_revisions", "page_presence", "page_media"]) {
      expect(await rows(SARA, table)).toEqual([]);
    }
    expect(await memories(SARA, space)).toEqual([]);
    expect(await save(SARA, saraPage, "x", 3)).toMatchObject({ status: "not_allowed" });
    expect((await as(SARA, "select * from storage.objects")).length).toBe(0);
  });

  it("lets a former member erase their own page without regaining access", async () => {
    expect(await call(SARA, "public.remove_page($1)", [saraPage])).toBe("ok");
    expect(await rows(SARA, "book_pages")).toEqual([]);
    const page = (await db.query("select body_text, removed_at, yjs_state from public.book_pages where id = $1", [saraPage])).rows[0] as Record<string, unknown>;
    expect(page.body_text).toBe("");
    expect(page.removed_at).not.toBeNull();
    for (const table of ["page_updates", "page_revisions", "page_media"]) {
      expect((await db.query(`select 1 from public.${table} where page_id = $1`, [saraPage])).rows).toEqual([]);
    }
  });

  it("keeps an ownerless book readable and closed to writing", async () => {
    await db.query("delete from auth.users where id = $1", [AMNA]);
    expect(await rows(LATE, "book_pages")).not.toEqual([]);
    await expect(call(LATE, "public.create_spread($1, '2026-12-01')", [space])).rejects.toThrow(/not allowed/);
    const latePage = await call(LATE, "public.open_page($1)", [spread]);
    expect(latePage).toBeNull();
    // The departed author's permission went with their account.
    expect(await memories(LATE, space)).toEqual([]);
  });
});
