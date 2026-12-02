/** Until 20261202000000 is applied: deleting an entry keeps its reminders, unlinked. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AMNA, bookWorld, type BookWorld } from "./book-world";
import { reminderHelpers } from "./reminder-helpers";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());

const { save, seen, entry } = reminderHelpers(() => w);

describe("reminders linked to a diary entry (applied schema)", () => {
  it("survive the entry's deletion, with the link removed", async () => {
    const mine = await entry(AMNA, "mine");
    const { id } = await save(AMNA, "From diary", "2030-01-01 09:00", { entry: mine });
    await w.as(AMNA, "delete from public.diary_entries where id = $1", [mine]);
    expect(await seen(AMNA)).toEqual(["From diary"]);
    expect((await w.db.query("select source_entry_id from public.reminders where id = $1", [id])).rows).toEqual([{ source_entry_id: null }]);
  });
});
