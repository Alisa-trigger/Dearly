/** File reading, notes and the deletion queue. Must hold with and without proposed migrations. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());

describe("reading files", () => {
  it("lets members of the spread read a file, and nobody else", async () => {
    const { amnaPage } = await w.newSpread();
    const file = await w.store(w.path(amnaPage, "photo.jpg"));
    expect(await Promise.all([AMNA, SARA].map((user) => w.canRead(user, file)))).toEqual([true, true]);
    expect(await w.canRead(ZAIN, file)).toBe(false);
    expect(await w.canRead(null, file)).toBe(false);
  });

  it("hides an earlier spread's files from a member without history", async () => {
    const file = await w.store(w.path(w.earlyPage, "early.jpg"));
    expect(await w.canRead(AMNA, file)).toBe(true);
    expect(await w.canRead(SARA, file)).toBe(false);
  });

  it("refuses a file filed under the wrong space", async () => {
    const { amnaPage } = await w.newSpread();
    const file = await w.store(`00000000-0000-4000-8000-000000000099/${amnaPage}/photo.jpg`);
    expect(await w.canRead(AMNA, file)).toBe(false);
  });

  it("lets no browser rename or move a file", async () => {
    const { amnaPage } = await w.newSpread();
    const file = await w.store(w.path(amnaPage, "fixed.jpg"));
    for (const user of [AMNA, SARA, ZAIN]) {
      expect(await w.as(user, "update storage.objects set name = $2 where name = $1 returning name", [file, `${file}.moved`])).toEqual([]);
    }
    expect(await w.canRead(AMNA, file)).toBe(true);
  });
});

describe("notes and records", () => {
  const note = (user: string, page: string) => w.call(user, "public.add_page_note_or_media($1, 'note', null, 'n', null, 0)", [page]);

  it("accepts notes only on your own page, only while it is not paused, at most 20", async () => {
    const { amnaPage } = await w.newSpread();
    await expect(note(SARA, amnaPage)).rejects.toThrow(/not allowed/);
    await expect(note(ZAIN, amnaPage)).rejects.toThrow(/not allowed/);
    await w.call(AMNA, "public.pause_page($1)", [amnaPage]);
    await expect(note(AMNA, amnaPage)).rejects.toThrow(/not allowed/);
    await w.as(AMNA, "select * from public.resume_page($1, null, null, 0)", [amnaPage]);
    for (let i = 0; i < 20; i++) await note(AMNA, amnaPage);
    await expect(note(AMNA, amnaPage)).rejects.toThrow(/too many/);
  });

  it("never lets a browser write records or see the deletion queue", async () => {
    for (const sql of [
      "insert into public.page_media (page_id, spread_id, space_id, kind) select id, spread_id, space_id, 'note' from public.book_pages limit 1",
      "update public.page_media set caption = 'x'",
      "delete from public.page_media",
      "select * from public.media_deletions",
      "delete from public.media_deletions",
    ]) {
      await expect(w.as(AMNA, sql)).rejects.toThrow(/permission denied/);
    }
  });
});

describe("removal", () => {
  it("hides a removed page's files at once and queues them", async () => {
    const { amnaPage } = await w.newSpread();
    const file = await w.store(w.path(amnaPage, "unrecorded.jpg"));
    expect(await w.call(AMNA, "public.remove_page($1)", [amnaPage])).toBe("ok");
    expect(await w.canRead(AMNA, file)).toBe(false);
    expect(await w.queued()).toContain(file);
  });

  it("ends a removed member's access, and still lets them erase their own page", async () => {
    const { amnaPage, saraPage } = await w.newSpread();
    const theirs = await w.store(w.path(saraPage, "mine.jpg"));
    const others = await w.store(w.path(amnaPage, "amna.jpg"));
    await w.call(AMNA, "public.remove_member($1, 'sara')", [w.space]);
    expect(await w.canRead(SARA, theirs)).toBe(false);
    expect(await w.canRead(SARA, others)).toBe(false);
    expect(await w.call(SARA, "public.remove_page($1)", [saraPage])).toBe("ok");
    expect(await w.queued()).toContain(theirs);
    expect(await w.queued()).not.toContain(others);
  });
});
