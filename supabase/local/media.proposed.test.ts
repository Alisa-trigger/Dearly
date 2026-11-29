/** What 20261130020000 changes. Runs only when proposed migrations are loaded. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import applied from "../applied-migrations.json";
import { AMNA, b64, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";
import { allMigrations, migrationSql } from "./schema";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());

describe("browsers cannot write files", () => {
  it("refuses every direct upload, whoever asks and whatever the name or page state", async () => {
    const { amnaPage } = await w.newSpread();
    const attempts = ["photo.jpg", "..", "bad name.jpg"].map((f) => w.path(amnaPage, f)).concat("nonsense");
    for (const paused of [false, true]) {
      if (paused) await w.call(AMNA, "public.pause_page($1)", [amnaPage]);
      for (const user of [AMNA, SARA, ZAIN, null]) {
        for (const name of attempts) await expect(w.upload(user, name)).rejects.toThrow(/row-level security/);
      }
    }
    expect((await w.db.query("select 1 from storage.objects")).rows).toEqual([]);
  });

  it("lets no browser delete a stored file, the author included", async () => {
    const { amnaPage } = await w.newSpread();
    const file = await w.store(w.path(amnaPage, "keep.jpg"));
    for (const user of [AMNA, SARA, ZAIN]) {
      expect(await w.as(user, "delete from storage.objects where name = $1 returning name", [file])).toEqual([]);
    }
    expect(await w.canRead(AMNA, file)).toBe(true);
  });

  it("creates no file records from a browser", async () => {
    const { amnaPage, saraPage } = await w.newSpread();
    const add = (user: string, kind: string | null, path: string | null) =>
      w.as(user, "select public.add_page_note_or_media($1, $2, $3, 'x', 'image/jpeg', 10)", [amnaPage, kind, path]);
    for (const [kind, path] of [
      ["image", w.path(amnaPage, "photo.jpg")],
      ["image", w.path(saraPage, "photo.jpg")],
      ["image", w.path(amnaPage, "../x.jpg")],
      ["image", null],
      ["note", w.path(amnaPage, "photo.jpg")],
      [null, null],
    ]) {
      await expect(add(AMNA, kind, path)).rejects.toThrow(/not allowed/);
    }
    expect(await w.as(AMNA, "select 1 from public.page_media where page_id = $1", [amnaPage])).toEqual([]);
  });

  it("leaves no upload helper behind and no new function open to browsers", async () => {
    const { rows } = await w.db.query(
      `select to_regprocedure('private.media_upload_allowed(text)') as helper,
              has_function_privilege('authenticated', 'private.queue_deleted_page_files()', 'execute') as can_run`,
    );
    expect(rows).toEqual([{ helper: null, can_run: false }]);
  });
});

describe("resume, paths and the queue", () => {
  it("keeps a draft that differs from what is being published", async () => {
    const { amnaPage } = await w.newSpread();
    await w.call(AMNA, "public.pause_page($1)", [amnaPage]);
    await w.call(AMNA, "public.save_draft($1, $2, 'only in the draft')", [amnaPage, b64("d")]);
    const resume = (text: string) => w.as(AMNA, "select * from public.resume_page($1, 'ZA==', $2, 0)", [amnaPage, text]);
    expect(await resume("different words")).toEqual([{ status: "draft_unpublished", version: 0 }]);
    expect(await w.as(AMNA, "select body_text from public.page_drafts where page_id = $1", [amnaPage])).toEqual([{ body_text: "only in the draft" }]);
    expect(await w.as(AMNA, "select paused, body_text from public.book_pages where id = $1", [amnaPage])).toEqual([{ paused: true, body_text: "" }]);
    expect(await resume("only in the draft")).toEqual([{ status: "ok", version: 1 }]);
  });

  it("refuses malformed paths without an error", async () => {
    const { amnaPage } = await w.newSpread();
    for (const name of [`${w.space}/------------------------------------/x`, "x", `${w.space}/${amnaPage}`, `${w.space}/${amnaPage}/a/b`]) {
      await w.store(name);
      expect(await w.canRead(AMNA, name)).toBe(false);
    }
    await w.db.exec("delete from storage.objects");
  });

  it("queues an already processed path again when its page is removed", async () => {
    const { amnaPage } = await w.newSpread();
    const unrecorded = await w.store(w.path(amnaPage, "again.jpg"));
    const recorded = w.path(amnaPage, "recorded.jpg");
    await w.db.query(
      "insert into public.page_media (page_id, spread_id, space_id, kind, storage_path) select id, spread_id, space_id, 'image', $2 from public.book_pages where id = $1",
      [amnaPage, recorded],
    );
    await w.db.query("insert into public.media_deletions (path, deleted_at) values ($1, now()), ($2, now())", [unrecorded, recorded]);
    await w.call(AMNA, "public.remove_page($1)", [amnaPage]);
    expect((await w.queued()).filter((p) => p.includes(amnaPage))).toEqual([unrecorded, recorded]);
  });

  it("queues unrecorded files when pages are deleted with their space", async () => {
    const { amnaPage, saraPage } = await w.newSpread();
    const files = [await w.store(w.path(amnaPage, "orphan.jpg")), await w.store(w.path(saraPage, "orphan.jpg"))];
    await w.db.query("delete from public.shared_spaces where id = $1", [w.space]);
    expect(await w.queued()).toEqual(expect.arrayContaining(files));
  });
});

describe("applying it to a database that already has data", () => {
  it("keeps every row and file, and files stay readable", async () => {
    const old = await bookWorld(applied);
    try {
      const { amnaPage } = await old.newSpread();
      const file = old.path(amnaPage, "before.jpg");
      await old.upload(AMNA, file);
      await old.call(AMNA, "public.add_page_note_or_media($1, 'image', $2, 'c', 'image/jpeg', 1)", [amnaPage, file]);
      const counts = async () =>
        (await old.db.query(
          `select (select count(*)::int from public.book_pages) pages, (select count(*)::int from public.page_media) records,
                  (select count(*)::int from storage.objects) files, (select count(*)::int from public.media_deletions) queued`,
        )).rows;
      const before = await counts();
      for (const name of allMigrations().filter((f) => !applied.includes(f))) await old.db.exec(migrationSql(name));
      expect(await counts()).toEqual(before);
      expect(await old.canRead(SARA, file)).toBe(true);
      expect(await old.canRead(ZAIN, file)).toBe(false);
    } finally {
      await old.db.close();
    }
  }, 120000);
});
