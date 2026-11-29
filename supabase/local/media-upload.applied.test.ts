/**
 * Direct browser uploads, as the live project allows them today. These rules stay
 * tested for as long as 20261130020000 is not applied.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());

describe("direct uploads (applied schema)", () => {
  it("accepts only the author's own page folder", async () => {
    const { amnaPage, saraPage } = await w.newSpread();
    const file = w.path(amnaPage, "photo.jpg");
    const add = (user: string, p: string) =>
      w.as(user, "select public.add_page_note_or_media($1, 'image', $2, 'x', 'image/jpeg', 10)", [amnaPage, p]);
    await expect(add(SARA, file)).rejects.toThrow(/not allowed/);
    await expect(add(AMNA, w.path(saraPage, "photo.jpg"))).rejects.toThrow(/invalid path/);
    await expect(add(AMNA, w.path(amnaPage, "../x.jpg"))).rejects.toThrow(/invalid path/);
    await add(AMNA, file);
    expect(await w.as(SARA, "select 1 from public.page_media where page_id = $1", [amnaPage])).toHaveLength(1);

    await expect(w.upload(SARA, file)).rejects.toThrow(/row-level security/);
    await expect(w.upload(ZAIN, file)).rejects.toThrow(/row-level security/);
    await expect(w.upload(null, file)).rejects.toThrow(/row-level security/);
    await expect(w.upload(AMNA, "nonsense")).rejects.toThrow(/row-level security/);
    await w.upload(AMNA, file);
    expect([await w.canRead(SARA, file), await w.canRead(ZAIN, file)]).toEqual([true, false]);
  });

  it("refuses uploads to a paused page, bad names and more than 20 files, and queues every file on removal", async () => {
    const { amnaPage } = await w.newSpread();
    const upload = (file: string) => w.upload(AMNA, w.path(amnaPage, file));
    await upload("a.jpg");
    await w.call(AMNA, "public.pause_page($1)", [amnaPage]);
    await expect(upload("while-paused.jpg")).rejects.toThrow(/row-level security/);
    await w.as(AMNA, "select * from public.resume_page($1, null, null, 0)", [amnaPage]);
    await expect(upload("..")).rejects.toThrow(/row-level security/);
    await expect(upload("bad name.jpg")).rejects.toThrow(/row-level security/);
    for (let i = 0; i < 19; i++) await upload(`f${i}.jpg`);
    await expect(upload("one-too-many.jpg")).rejects.toThrow(/row-level security/);

    // Recorded or not, every file of a removed page is queued.
    await w.call(AMNA, "public.add_page_note_or_media($1, 'image', $2, null, 'image/jpeg', 1)", [amnaPage, w.path(amnaPage, "a.jpg")]);
    expect(await w.call(AMNA, "public.remove_page($1)", [amnaPage])).toBe("ok");
    const files = (await w.queued()).filter((p) => p.includes(amnaPage));
    expect(files).toHaveLength(20);
    expect(files).toContain(w.path(amnaPage, "a.jpg"));
    expect(files).toContain(w.path(amnaPage, "f3.jpg"));
  });

  it("lets only the author delete a stored file", async () => {
    const { amnaPage } = await w.newSpread();
    const file = await w.store(w.path(amnaPage, "keep.jpg"));
    const remove = (user: string) => w.as(user, "delete from storage.objects where name = $1 returning name", [file]);
    expect(await remove(SARA)).toEqual([]);
    expect(await remove(ZAIN)).toEqual([]);
    expect(await remove(AMNA)).toEqual([{ name: file }]);
  });
});
