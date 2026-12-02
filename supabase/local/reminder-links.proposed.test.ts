/** Reminders and their source entry or page: deleted with it unless detached (migration 20261202000000). */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";
import { reminderHelpers } from "./reminder-helpers";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());
beforeEach(() => w.db.exec("delete from public.reminders"));

const { save, complete, seen } = reminderHelpers(() => w);

describe("personal reminders linked to a diary entry", () => {
  it("is deleted with the diary entry it came from, history included", async () => {
    const entry = (await w.as(AMNA, "insert into public.diary_entries (body_text) values ('Call Nani on the 5th') returning id"))[0].id as string;
    const other = (await w.as(AMNA, "insert into public.diary_entries (body_text) values ('another day') returning id"))[0].id as string;
    const linked = await save(AMNA, "Call Nani", "2030-05-05 18:00", { entry, repeat: "weekly" });
    const kept = await save(AMNA, "Other entry's reminder", "2030-05-06 18:00", { entry: other });
    const free = await save(AMNA, "Not linked to anything", "2030-05-07 18:00");
    await complete(AMNA, linked.id); // so it has history
    await w.as(AMNA, "delete from public.diary_entries where id = $1", [entry]);
    expect(await seen(AMNA)).toEqual(["Not linked to anything", "Other entry's reminder"]);
    expect((await w.db.query("select 1 from public.reminder_events where reminder_id = $1", [linked.id])).rows).toEqual([]);
    expect(kept.status).toBe("ok");
    expect(free.status).toBe("ok");
  });

  it("survives its entry's deletion only if detached first, by its owner", async () => {
    const entry = (await w.as(AMNA, "insert into public.diary_entries (body_text) values ('mine') returning id"))[0].id as string;
    const { id } = await save(AMNA, "Keep me", "2030-01-01 09:00", { entry });
    expect(await w.call(SARA, "public.detach_reminder_source($1)", [id])).toBe("not_found");
    expect(await w.call(ZAIN, "public.detach_reminder_source($1)", [id])).toBe("not_found");
    expect(await w.call(AMNA, "public.detach_reminder_source($1)", [id])).toBe("ok");
    expect(await w.call(AMNA, "public.detach_reminder_source($1)", [id])).toBe("nothing");
    expect((await w.db.query("select source_entry_id from public.reminders where id = $1", [id])).rows).toEqual([{ source_entry_id: null }]);
    await w.as(AMNA, "delete from public.diary_entries where id = $1", [entry]);
    expect(await seen(AMNA)).toEqual(["Keep me"]);
  });

  it("is deleted with the account's entries when the whole diary goes", async () => {
    // Its own world: removing this account would close the space the other tests use.
    const world = await bookWorld();
    try {
      const entry = (await world.as(AMNA, "insert into public.diary_entries (body_text) values ('mine') returning id"))[0].id as string;
      await world.as(AMNA, "select * from public.save_reminder(null, null, 'From diary', '', '2030-01-01 09:00', 'Asia/Karachi', 'none', $1, null)", [entry]);
      await world.db.query("delete from auth.users where id = $1", [AMNA]);
      expect((await world.db.query("select 1 from public.reminders")).rows).toEqual([]);
    } finally {
      await world.db.close();
    }
  }, 120000);
});

describe("shared reminders linked to a page", () => {
  it("survive their page's removal only if detached first, by their maker or the space creator", async () => {
    const { amnaPage } = await w.newSpread();
    const { id } = await save(AMNA, "Shared keeper", "2030-01-01 09:00", { space: w.space, page: amnaPage });
    expect(await w.call(SARA, "public.detach_reminder_source($1)", [id])).toBe("not_found");
    expect(await w.call(ZAIN, "public.detach_reminder_source($1)", [id])).toBe("not_found");
    expect(await w.call(AMNA, "public.detach_reminder_source($1)", [id])).toBe("ok");
    await w.call(AMNA, "public.remove_page($1)", [amnaPage]);
    expect(await seen(SARA)).toEqual(["Shared keeper"]);
  });
});
