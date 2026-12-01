/** Reminders on local Postgres: access, recurrence, history, duplicates and deletion. */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());
beforeEach(() => w.db.exec("delete from public.reminders"));

type Extra = { id?: string | null; space?: string | null; zone?: string; repeat?: string; entry?: string | null; page?: string | null; notes?: string };
async function save(user: string, title: string, local: string, x: Extra = {}) {
  const rows = await w.as(user, "select * from public.save_reminder($1, $2, $3, $4, $5::timestamp, $6, $7, $8, $9)",
    [x.id ?? null, x.space ?? null, title, x.notes ?? "", local, x.zone ?? "Asia/Karachi", x.repeat ?? "none", x.entry ?? null, x.page ?? null]);
  return rows[0] as { status: string; id: string };
}
const get = async (id: string) =>
  (await w.db.query<{ due: string; status: string; occurrence: number; title: string }>(
    "select to_char(due_at at time zone timezone, 'YYYY-MM-DD HH24:MI') as due, status, occurrence, title from public.reminders where id = $1", [id])).rows[0];
const complete = async (user: string, id: string) => {
  const { due_at } = (await w.db.query<{ due_at: string }>("select due_at::text from public.reminders where id = $1", [id])).rows[0];
  return w.call(user, "public.complete_reminder($1, $2::timestamptz)", [id, due_at]);
};
const seen = async (user: string) => (await w.as(user, "select title from public.reminders order by title")).map((r) => r.title);

describe("personal reminders", () => {
  it("belong to one person only, and are written only through the functions", async () => {
    const { id } = await save(AMNA, "Call Nani", "2030-05-01 18:30");
    expect(await seen(AMNA)).toEqual(["Call Nani"]);
    expect(await seen(SARA)).toEqual([]);
    await expect(w.as(null, "select * from public.reminders")).rejects.toThrow(/permission denied/);
    for (const user of [SARA, ZAIN]) {
      expect(await save(user, "hacked", "2030-05-01 18:30", { id })).toMatchObject({ status: "not_found" });
      expect(await w.call(user, "public.delete_reminder($1)", [id])).toBe("not_found");
      expect(await complete(user, id)).toBe("not_found");
      expect(await w.call(user, "public.reopen_reminder($1)", [id])).toBe("not_found");
    }
    for (const sql of ["update public.reminders set title = 'x'", "delete from public.reminders",
      "insert into public.reminder_events (reminder_id, occurrence, due_at) select id, 0, now() from public.reminders"]) {
      await expect(w.as(AMNA, sql)).rejects.toThrow(/permission denied/);
    }
    expect((await get(id)).title).toBe("Call Nani");
  });

  it("refuses bad input", async () => {
    for (const [title, local, extra] of [
      ["", "2030-01-01 09:00", {}], ["x".repeat(201), "2030-01-01 09:00", {}], ["t", "1800-01-01 09:00", {}],
      ["t", "2030-01-01 09:00", { zone: "Mars/Olympus" }], ["t", "2030-01-01 09:00", { repeat: "hourly" }],
    ] as [string, string, Extra][]) {
      expect(await save(AMNA, title, local, extra)).toMatchObject({ status: "invalid" });
    }
  });

  it("completes once, however often it is pressed, and can be reopened", async () => {
    const { id } = await save(AMNA, "Pay fee", "2030-05-01 10:00");
    const { due_at } = (await w.db.query<{ due_at: string }>("select due_at::text from public.reminders where id = $1", [id])).rows[0];
    const press = () => w.call(AMNA, "public.complete_reminder($1, $2::timestamptz)", [id, due_at]);
    expect(await press()).toBe("ok");
    expect(await press()).toBe("stale");
    expect((await get(id)).status).toBe("done");
    expect(await w.as(AMNA, "select reopened_at from public.reminder_events")).toEqual([{ reopened_at: null }]);
    expect(await w.call(AMNA, "public.reopen_reminder($1)", [id])).toBe("ok");
    expect(await get(id)).toMatchObject({ status: "active", due: "2030-05-01 10:00" });
    expect((await w.as(AMNA, "select reopened_at from public.reminder_events"))[0].reopened_at).not.toBeNull();
    expect(await w.call(AMNA, "public.reopen_reminder($1)", [id])).toBe("nothing");
  });

  it("repeats monthly from the original day, without drifting after short months", async () => {
    const { id } = await save(AMNA, "Rent", "2030-01-31 09:00", { repeat: "monthly" });
    const dates = [(await get(id)).due];
    for (let i = 0; i < 3; i++) {
      await complete(AMNA, id);
      dates.push((await get(id)).due);
    }
    expect(dates).toEqual(["2030-01-31 09:00", "2030-02-28 09:00", "2030-03-31 09:00", "2030-04-30 09:00"]);
    expect((await get(id)).status).toBe("active");
  });

  it("keeps the same local time across a daylight-saving change", async () => {
    const { id } = await save(AMNA, "Walk", "2030-03-30 08:00", { zone: "Europe/London", repeat: "daily" });
    await complete(AMNA, id);
    expect((await get(id)).due).toBe("2030-03-31 08:00");
    const utc = (await w.db.query<{ h: string }>("select to_char(due_at at time zone 'UTC', 'HH24') h from public.reminders where id = $1", [id])).rows[0].h;
    expect(utc).toBe("07");
  });

  it("starts a yearly date from the past at its next occurrence, and a one-off stays overdue", async () => {
    const birthday = await save(AMNA, "Birthday", "2000-02-29 09:00", { repeat: "yearly" });
    const due = (await w.db.query<{ future: boolean }>("select due_at > now() as future from public.reminders where id = $1", [birthday.id])).rows[0];
    expect(due.future).toBe(true);
    const late = await save(AMNA, "Late", "2020-01-01 09:00");
    expect(await get(late.id)).toMatchObject({ due: "2020-01-01 09:00", status: "active" });
  });

  it("does not pile up missed repeats", async () => {
    const { id } = await save(AMNA, "Water plants", "2030-01-01 09:00", { repeat: "daily" });
    await w.db.query("update public.reminders set anchor_local = '2020-01-01 09:00', due_at = '2020-01-01 04:00+00' where id = $1", [id]);
    await complete(AMNA, id);
    const { rows } = await w.db.query<{ soon: boolean }>("select due_at > now() and due_at <= now() + interval '25 hours' as soon from public.reminders where id = $1", [id]);
    expect(rows[0].soon).toBe(true);
  });

  it("will not hold the same reminder twice", async () => {
    await save(AMNA, "Call Nani", "2030-05-01 18:30");
    expect(await save(AMNA, "  call nani ", "2030-05-01 18:30")).toMatchObject({ status: "duplicate" });
    expect(await save(AMNA, "Call Nani", "2030-05-02 18:30")).toMatchObject({ status: "ok" });
    expect(await save(SARA, "Call Nani", "2030-05-01 18:30")).toMatchObject({ status: "ok" });
  });

  it("changes the schedule on edit, and deleting removes it with its history", async () => {
    const { id } = await save(AMNA, "Gym", "2030-01-01 07:00", { repeat: "weekly" });
    await complete(AMNA, id);
    expect(await save(AMNA, "Gym", "2030-03-05 08:00", { id, repeat: "weekly" })).toMatchObject({ status: "ok" });
    expect(await get(id)).toMatchObject({ due: "2030-03-05 08:00", occurrence: 0 });
    expect(await w.call(AMNA, "public.delete_reminder($1)", [id])).toBe("ok");
    expect((await w.db.query("select 1 from public.reminder_events where reminder_id = $1", [id])).rows).toEqual([]);
  });

  it("links only your own diary entry, and survives that entry's deletion", async () => {
    const entry = (await w.as(AMNA, "insert into public.diary_entries (body_text) values ('mine') returning id"))[0].id as string;
    expect(await save(SARA, "steal", "2030-01-01 09:00", { entry })).toMatchObject({ status: "not_allowed" });
    expect(await save(AMNA, "share", "2030-01-01 09:00", { entry, space: w.space })).toMatchObject({ status: "not_allowed" });
    const { id } = await save(AMNA, "From diary", "2030-01-01 09:00", { entry });
    await w.as(AMNA, "delete from public.diary_entries where id = $1", [entry]);
    expect((await w.db.query("select source_entry_id from public.reminders where id = $1", [id])).rows).toEqual([{ source_entry_id: null }]);
  });
});

describe("shared reminders", () => {
  it("are visible and completable to members, editable only by maker or space creator", async () => {
    const mine = await save(SARA, "Sara's plan", "2030-01-01 09:00", { space: w.space });
    expect(mine.status).toBe("ok");
    expect(await seen(AMNA)).toEqual(["Sara's plan"]);
    expect(await seen(ZAIN)).toEqual([]);
    expect(await save(ZAIN, "no", "2030-01-01 09:00", { space: w.space })).toMatchObject({ status: "not_allowed" });
    const amnas = await save(AMNA, "Amna's plan", "2030-02-01 09:00", { space: w.space });
    expect(await save(SARA, "changed", "2030-02-01 09:00", { id: amnas.id })).toMatchObject({ status: "not_found" });
    expect(await w.call(SARA, "public.delete_reminder($1)", [amnas.id])).toBe("not_found");
    expect(await complete(SARA, amnas.id)).toBe("ok");
    expect(await save(AMNA, "Sara's new plan", "2030-01-01 09:00", { id: mine.id })).toMatchObject({ status: "ok" });
    expect(await w.call(AMNA, "public.delete_reminder($1)", [mine.id])).toBe("ok");
  });

  it("follow history access", async () => {
    const { id } = await save(AMNA, "Older plan", "2030-01-01 09:00", { space: w.space });
    await w.db.query("update public.reminders set created_at = now() - interval '3 days' where id = $1", [id]);
    expect(await seen(SARA)).toEqual([]); // Sara joined without history
    expect(await complete(SARA, id)).toBe("not_found");
    const old = await save(AMNA, "From an old page", "2030-01-01 10:00", { space: w.space, page: w.earlyPage });
    expect(old.status).toBe("ok");
    expect(await seen(AMNA)).toContain("From an old page");
    expect(await seen(SARA)).toEqual([]);
    expect(await save(SARA, "probe", "2030-01-01 11:00", { space: w.space, page: w.earlyPage })).toMatchObject({ status: "not_allowed" });
  });

  it("stay when memory permission is withdrawn, while the page leaves what the agent can read", async () => {
    const { amnaPage } = await w.newSpread();
    await w.as(AMNA, "select * from public.save_page($1, 'eA==', 'Picnic on Friday', 0)", [amnaPage]);
    await w.call(AMNA, "public.add_to_memories($1)", [amnaPage]);
    await save(SARA, "Picnic", "2030-01-01 09:00", { space: w.space, page: amnaPage });
    const memories = async () => (await w.as(SARA, "select page_id from public.list_shared_memories($1)", [w.space])).map((r) => r.page_id);
    expect(await memories()).toContain(amnaPage);

    expect(await w.call(AMNA, "public.remove_from_memories($1)", [amnaPage])).toBe("ok");
    expect(await memories()).not.toContain(amnaPage);
    expect(await seen(SARA)).toEqual(["Picnic"]);
    expect(await seen(AMNA)).toEqual(["Picnic"]);

    // Deleting the page itself is different: the reminder goes with it.
    await w.call(AMNA, "public.remove_page($1)", [amnaPage]);
    expect(await seen(SARA)).toEqual([]);
  });

  it("disappear with the page they came from", async () => {
    const { amnaPage } = await w.newSpread();
    await save(AMNA, "From a page", "2030-01-01 09:00", { space: w.space, page: amnaPage });
    await w.call(AMNA, "public.remove_page($1)", [amnaPage]);
    expect((await w.db.query("select 1 from public.reminders where title = 'From a page'")).rows).toEqual([]);
  });

  it("are closed to a removed member, who may still delete their own", async () => {
    const mine = await save(SARA, "Sara made this", "2030-01-01 09:00", { space: w.space });
    const other = await save(AMNA, "Amna made this", "2030-01-02 09:00", { space: w.space });
    await w.call(AMNA, "public.remove_member($1, 'sara')", [w.space]);
    expect(await seen(SARA)).toEqual([]);
    expect(await complete(SARA, other.id)).toBe("not_found");
    expect(await w.call(SARA, "public.delete_reminder($1)", [other.id])).toBe("not_found");
    expect(await w.call(SARA, "public.delete_reminder($1)", [mine.id])).toBe("ok");
    expect(await seen(AMNA)).toEqual(["Amna made this"]);
  });

  it("cannot change once their space has no owner", async () => {
    const world = await bookWorld();
    try {
      const rows = await world.as(AMNA, "select * from public.save_reminder(null, $1, 'Trip', '', '2030-01-01 09:00', 'Asia/Karachi', 'none')", [world.space]);
      await world.db.query("delete from auth.users where id = $1", [AMNA]);
      expect((await world.as(SARA, "select title from public.reminders")).map((r) => r.title)).toEqual(["Trip"]);
      const { due_at } = (await world.db.query<{ due_at: string }>("select due_at::text from public.reminders")).rows[0];
      expect(await world.call(SARA, "public.complete_reminder($1, $2::timestamptz)", [rows[0].id, due_at])).toBe("not_found");
      const added = await world.as(SARA, "select * from public.save_reminder(null, $1, 'New', '', '2030-01-01 09:00', 'Asia/Karachi', 'none')", [world.space]);
      expect(added[0].status).toBe("not_allowed");
    } finally {
      await world.db.close();
    }
  }, 120000);

  it("go with the space; deleting an account keeps shared ones without a name", async () => {
    await save(AMNA, "Personal", "2030-01-01 09:00");
    await save(AMNA, "Shared", "2030-01-02 09:00", { space: w.space });
    await w.db.query("delete from auth.users where id = $1", [AMNA]);
    expect((await w.db.query("select title, created_by from public.reminders")).rows).toEqual([{ title: "Shared", created_by: null }]);
    await w.db.query("delete from public.shared_spaces where id = $1", [w.space]);
    expect((await w.db.query("select 1 from public.reminders")).rows).toEqual([]);
  });
});

describe("undo script", () => {
  it("removes everything the migration added", async () => {
    await w.db.exec(readFileSync("supabase/rollback/20261201000000_reminders_undo.sql", "utf8"));
    const { rows } = await w.db.query(
      "select (select count(*)::int from pg_tables where tablename like 'reminder%') t, (select count(*)::int from pg_proc p where p.pronamespace::regnamespace::text in ('public','private') and p.proname like '%reminder%') f",
    );
    expect(rows).toEqual([{ t: 0, f: 0 }]);
  });
});
