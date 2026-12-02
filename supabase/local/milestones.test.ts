/** Milestones (migration 20261205000000): events of their own category, on local Postgres. */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());

const save = async (user: string, title: string, date: string, category: string, space: string | null = null, repeat = "none") =>
  (await w.as(user, "select * from public.save_event(null, $1, $2, '', '', $3, $4::date, null, 'Asia/Karachi', $5, 'explicit')", [space, title, category, date, repeat]))[0] as { status: string; id: string };
const seen = async (user: string, from: string, to: string) =>
  (await w.as(user, "select to_char(on_date, 'YYYY-MM-DD') d, title, category from public.list_event_occurrences($1::date, $2::date)", [from, to])).map((r) => `${r.d} ${r.title} [${r.category}]`);

describe("Milestones", () => {
  it("saves a milestone in the past, and lists it on its date", async () => {
    expect((await save(AMNA, "We met", "2019-08-14", "milestone")).status).toBe("ok");
    expect(await seen(AMNA, "2019-01-01", "2019-12-31")).toEqual(["2019-08-14 We met [milestone]"]);
  });

  it("can repeat yearly, so an anniversary of it shows every year", async () => {
    await save(AMNA, "First trip", "2020-03-02", "milestone", null, "yearly");
    expect(await seen(AMNA, "2024-01-01", "2024-12-31")).toContain("2024-03-02 First trip [milestone]");
  });

  it("keeps a personal milestone private", async () => {
    expect(await seen(SARA, "2019-01-01", "2019-12-31")).toEqual([]);
    expect(await seen(ZAIN, "2019-01-01", "2019-12-31")).toEqual([]);
  });

  it("shows a shared milestone to members only", async () => {
    expect((await save(AMNA, "Moved in together", "2022-05-01", "milestone", w.space)).status).toBe("ok");
    expect(await seen(SARA, "2022-01-01", "2022-12-31")).toEqual(["2022-05-01 Moved in together [milestone]"]);
    expect(await seen(ZAIN, "2022-01-01", "2022-12-31")).toEqual([]);
  });

  it("still refuses a made-up category", async () => {
    expect((await save(AMNA, "Odd", "2022-05-02", "secret")).status).toBe("invalid");
  });

  it("the check query reads false before and true after", async () => {
    const check = readFileSync("supabase/checks/20261205000000_milestones.sql", "utf8");
    expect((await w.db.query(check)).rows).toEqual([{ milestone_allowed: true }]);
    const undo = readFileSync("supabase/rollback/20261205000000_milestones_undo.sql", "utf8");
    await w.db.exec(undo);
    expect((await w.db.query(check)).rows).toEqual([{ milestone_allowed: false }]);
  });
});
