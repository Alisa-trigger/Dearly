/**
 * Upcoming Events, event reminders and multiple sources on local Postgres
 * (migration 20261202010000). Fictional accounts only.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";
import { reminderHelpers } from "./reminder-helpers";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());
beforeEach(() => w.db.exec("delete from public.events; delete from public.reminders"));

const { save: saveReminder, seen: seenReminders, entry } = reminderHelpers(() => w);

type Ev = { space?: string | null; id?: string | null; time?: string | null; repeat?: string; category?: string; basis?: string; entries?: string[]; pages?: string[]; zone?: string };
async function saveEvent(user: string, title: string, date: string, x: Ev = {}) {
  const rows = await w.as(
    user,
    "select * from public.save_event($1, $2, $3, 'about it', 'Lahore', $4, $5::date, $6::time, $7, $8, $9, $10::uuid[], $11::uuid[])",
    [x.id ?? null, x.space ?? null, title, x.category ?? "other", date, x.time ?? null, x.zone ?? "Asia/Karachi", x.repeat ?? "none", x.basis ?? "explicit", x.entries ?? null, x.pages ?? null],
  );
  return rows[0] as { status: string; id: string };
}
const titles = async (user: string) => (await w.as(user, "select title from public.events order by title")).map((r) => r.title);
const occurrences = async (user: string, from: string, to: string, space: string | null = null, category: string | null = null) =>
  (await w.as(user, "select to_char(on_date, 'YYYY-MM-DD') d, title from public.list_event_occurrences($1::date, $2::date, $3, $4)", [from, to, space, category])).map((r) => `${r.d} ${r.title}`);

describe("personal events", () => {
  it("belong to one person, and are written only through the functions", async () => {
    const { id } = await saveEvent(AMNA, "Sister's birthday", "2030-03-12", { category: "birthday", repeat: "yearly" });
    expect(await titles(AMNA)).toEqual(["Sister's birthday"]);
    expect(await titles(SARA)).toEqual([]);
    expect(await titles(ZAIN)).toEqual([]);
    await expect(w.as(null, "select * from public.events")).rejects.toThrow(/permission denied/);
    for (const user of [SARA, ZAIN]) {
      expect(await saveEvent(user, "hacked", "2030-03-12", { id })).toMatchObject({ status: "not_found" });
      expect(await w.call(user, "public.delete_event($1)", [id])).toBe("not_found");
      expect(await w.call(user, "public.detach_event_sources($1)", [id])).toBe("not_found");
    }
    for (const sql of ["update public.events set title = 'x'", "delete from public.events", "insert into public.event_sources (event_id, entry_id) select id, null from public.events"]) {
      await expect(w.as(AMNA, sql)).rejects.toThrow(/permission denied/);
    }
    expect(await occurrences(SARA, "2030-01-01", "2030-12-31")).toEqual([]);
  });

  it("can be created, edited and deleted, with every field kept", async () => {
    const { id } = await saveEvent(AMNA, "DSA presentation", "2030-05-10", { category: "exam", time: "10:30" });
    expect(await saveEvent(AMNA, "DSA presentation (final)", "2030-05-11", { id, category: "deadline", time: "11:00", basis: "inferred" })).toMatchObject({ status: "ok" });
    const row = (await w.db.query("select title, category, to_char(starts_on,'YYYY-MM-DD') d, starts_at::text t, location, description, date_basis from public.events where id = $1", [id])).rows[0];
    expect(row).toEqual({ title: "DSA presentation (final)", category: "deadline", d: "2030-05-11", t: "11:00:00", location: "Lahore", description: "about it", date_basis: "inferred" });
    expect(await w.call(AMNA, "public.delete_event($1)", [id])).toBe("ok");
    expect(await titles(AMNA)).toEqual([]);
  });

  it("refuses bad input", async () => {
    for (const [title, date, extra] of [
      ["", "2030-01-01", {}], ["x".repeat(201), "2030-01-01", {}], ["t", "1800-01-01", {}],
      ["t", "2030-01-01", { category: "party" }], ["t", "2030-01-01", { repeat: "hourly" }],
      ["t", "2030-01-01", { zone: "Mars/Olympus" }], ["t", "2030-01-01", { basis: "guess" }],
    ] as [string, string, Ev][]) {
      expect(await saveEvent(AMNA, title, date, extra)).toMatchObject({ status: "invalid" });
    }
  });

  it("will not hold the same event twice", async () => {
    await saveEvent(AMNA, "Anniversary", "2030-06-01", { repeat: "yearly" });
    expect(await saveEvent(AMNA, "  anniversary ", "2030-06-01", { repeat: "yearly" })).toMatchObject({ status: "duplicate" });
    expect(await saveEvent(AMNA, "Anniversary", "2030-06-02", { repeat: "yearly" })).toMatchObject({ status: "ok" });
    expect(await saveEvent(SARA, "Anniversary", "2030-06-01", { repeat: "yearly" })).toMatchObject({ status: "ok" });
  });

  it("lists occurrences in date order with repeats, and filters by category and range", async () => {
    await saveEvent(AMNA, "Hira's birthday", "2000-03-12", { category: "birthday", repeat: "yearly" });
    await saveEvent(AMNA, "Rent", "2030-01-31", { repeat: "monthly", category: "deadline" });
    await saveEvent(AMNA, "Exam", "2031-03-12", { category: "exam", time: "09:00" });
    await saveEvent(AMNA, "Gym", "2031-03-01", { repeat: "weekly", category: "plan" });
    await saveEvent(AMNA, "Leap day", "2028-02-29", { repeat: "yearly" });

    expect(await occurrences(AMNA, "2031-03-01", "2031-03-14")).toEqual([
      // On one day, all-day events come first, then timed ones.
      "2031-03-01 Gym", "2031-03-08 Gym", "2031-03-12 Hira's birthday", "2031-03-12 Exam",
    ]);
    expect(await occurrences(AMNA, "2031-03-01", "2031-03-14", null, "birthday")).toEqual(["2031-03-12 Hira's birthday"]);
    // A repeat from the past appears in the range, month ends are clamped, not skipped.
    expect(await occurrences(AMNA, "2030-02-01", "2030-04-30", null, "deadline")).toEqual(["2030-02-28 Rent", "2030-03-31 Rent", "2030-04-30 Rent"]);
    expect(await occurrences(AMNA, "2031-02-27", "2031-03-01", null, "other")).toEqual(["2031-02-28 Leap day"]);
    // Past events are listed too.
    expect(await occurrences(AMNA, "2001-03-01", "2001-03-31")).toEqual(["2001-03-12 Hira's birthday"]);
    await expect(w.as(AMNA, "select * from public.list_event_occurrences('2020-01-01', '2030-01-01')")).rejects.toThrow(/invalid range/);
  });
});

describe("events and diary entries", () => {
  it("link only your own entries, and are deleted with their entry unless detached", async () => {
    const mine = await entry(AMNA, "My sister's birthday is March 12.");
    const hers = await entry(SARA, "Private words.");
    expect(await saveEvent(AMNA, "Not mine", "2030-03-12", { entries: [hers] })).toMatchObject({ status: "not_allowed" });
    expect(await saveEvent(AMNA, "In a space", "2030-03-12", { entries: [mine], space: w.space })).toMatchObject({ status: "not_allowed" });

    const gone = await saveEvent(AMNA, "Goes with the entry", "2030-03-12", { entries: [mine] });
    const second = await entry(AMNA, "Another entry");
    const both = await saveEvent(AMNA, "From two entries", "2030-03-13", { entries: [mine, second] });
    const kept = await saveEvent(AMNA, "Kept on its own", "2030-03-14", { entries: [mine] });
    expect(await w.call(SARA, "public.detach_event_sources($1)", [kept.id])).toBe("not_found");
    expect(await w.call(AMNA, "public.detach_event_sources($1)", [kept.id])).toBe("ok");
    expect(await w.call(AMNA, "public.detach_event_sources($1)", [kept.id])).toBe("nothing");

    await w.as(AMNA, "delete from public.diary_entries where id = $1", [mine]);
    expect(await titles(AMNA)).toEqual(["Kept on its own"]);
    expect([gone.status, both.status]).toEqual(["ok", "ok"]);
  });

  it("are deleted with the whole diary", async () => {
    const world = await bookWorld();
    try {
      const e = (await world.as(AMNA, "insert into public.diary_entries (body_text) values ('x') returning id"))[0].id as string;
      await world.as(AMNA, "select * from public.save_event(null, null, 'T', '', '', 'other', '2030-01-01', null, 'Asia/Karachi', 'none', 'explicit', $1::uuid[], null)", [[e]]);
      await world.db.query("delete from auth.users where id = $1", [AMNA]);
      expect((await world.db.query("select 1 from public.events")).rows).toEqual([]);
    } finally {
      await world.db.close();
    }
  }, 120000);
});

describe("events and reminders are separate", () => {
  it("lets an event have several reminders, created only on request", async () => {
    const ev = await saveEvent(AMNA, "Exam", "2030-05-10", { category: "exam" });
    expect((await w.db.query("select 1 from public.reminders")).rows).toEqual([]);
    const day = await saveReminder(AMNA, "Exam today", "2030-05-10 08:00", { event: ev.id });
    const week = await saveReminder(AMNA, "Exam next week", "2030-05-03 08:00", { event: ev.id });
    expect([day.status, week.status]).toEqual(["ok", "ok"]);
    expect((await w.db.query("select count(*)::int n from public.reminders where event_id = $1", [ev.id])).rows).toEqual([{ n: 2 }]);
    // Other people cannot attach a reminder to it, and a reminder cannot cross scopes.
    expect(await saveReminder(SARA, "x", "2030-05-03 08:00", { event: ev.id })).toMatchObject({ status: "not_allowed" });
    expect(await saveReminder(AMNA, "x", "2030-05-03 08:00", { event: ev.id, space: w.space })).toMatchObject({ status: "not_allowed" });
  });

  it("deletes its reminders when the event is deleted", async () => {
    const ev = await saveEvent(AMNA, "Exam", "2030-05-10");
    await saveReminder(AMNA, "Exam today", "2030-05-10 08:00", { event: ev.id });
    const free = await saveReminder(AMNA, "Independent", "2030-05-11 08:00");
    expect(await w.call(AMNA, "public.delete_event($1)", [ev.id])).toBe("ok");
    expect(await seenReminders(AMNA)).toEqual(["Independent"]);
    expect(free.status).toBe("ok");
  });
});

describe("shared events", () => {
  it("are visible to members only, created by members, changed only by their maker or the space creator", async () => {
    const mine = await saveEvent(SARA, "Sara's plan", "2030-04-01", { space: w.space });
    expect(mine.status).toBe("ok");
    expect(await titles(AMNA)).toEqual(["Sara's plan"]);
    expect(await titles(ZAIN)).toEqual([]);
    expect(await saveEvent(ZAIN, "intruder", "2030-04-01", { space: w.space })).toMatchObject({ status: "not_allowed" });
    const amnas = await saveEvent(AMNA, "Our anniversary", "2030-06-01", { space: w.space, category: "anniversary", repeat: "yearly" });
    expect(await saveEvent(SARA, "changed", "2030-06-01", { id: amnas.id })).toMatchObject({ status: "not_found" });
    expect(await w.call(SARA, "public.delete_event($1)", [amnas.id])).toBe("not_found");
    expect(await saveEvent(AMNA, "Sara's new plan", "2030-04-02", { id: mine.id })).toMatchObject({ status: "ok" });
    expect(await occurrences(SARA, "2030-06-01", "2030-06-01", w.space)).toEqual(["2030-06-01 Our anniversary"]);
    // Who made it, and in which space; a non-member learns neither.
    expect(await w.as(SARA, "select created_by_username u, space_name s, reminder_count r from public.list_event_occurrences('2030-06-01', '2030-06-01', $1)", [w.space]))
      .toEqual([{ u: "amna", s: "Book", r: 0 }]);
    expect(await w.as(ZAIN, "select 1 from public.list_event_occurrences('2030-06-01', '2030-06-01')")).toEqual([]);
    expect(await occurrences(ZAIN, "2030-06-01", "2030-06-01", w.space)).toEqual([]);
    // Personal events never appear in a shared view.
    await saveEvent(AMNA, "My secret surprise", "2030-06-01");
    expect(await occurrences(SARA, "2030-06-01", "2030-06-01")).toEqual(["2030-06-01 Our anniversary"]);
  });

  it("follow history access", async () => {
    const { id } = await saveEvent(AMNA, "Older event", "2030-01-01", { space: w.space });
    await w.db.query("update public.events set created_at = now() - interval '3 days' where id = $1", [id]);
    expect(await titles(SARA)).toEqual([]); // Sara joined without history
    expect(await occurrences(SARA, "2030-01-01", "2030-01-01")).toEqual([]);
    const fromOld = await saveEvent(AMNA, "From an old page", "2030-01-02", { space: w.space, pages: [w.earlyPage] });
    expect(fromOld.status).toBe("ok");
    expect(await titles(SARA)).toEqual([]);
    expect(await saveEvent(SARA, "probe", "2030-01-03", { space: w.space, pages: [w.earlyPage] })).toMatchObject({ status: "not_allowed" });
  });

  it("are closed to a removed member, who may still delete their own", async () => {
    const mine = await saveEvent(SARA, "Sara made this", "2030-04-01", { space: w.space });
    const other = await saveEvent(AMNA, "Amna made this", "2030-04-02", { space: w.space });
    await w.call(AMNA, "public.remove_member($1, 'sara')", [w.space]);
    expect(await titles(SARA)).toEqual([]);
    expect(await w.call(SARA, "public.delete_event($1)", [other.id])).toBe("not_found");
    expect(await w.call(SARA, "public.delete_event($1)", [mine.id])).toBe("ok");
    expect(await titles(AMNA)).toEqual(["Amna made this"]);
  });

  it("cannot change once their space has no owner", async () => {
    const world = await bookWorld();
    try {
      await world.as(AMNA, "select * from public.save_event(null, $1, 'Trip', '', '', 'plan', '2030-01-01', null, 'Asia/Karachi', 'none', 'explicit')", [world.space]);
      await world.db.query("delete from auth.users where id = $1", [AMNA]);
      expect((await world.as(SARA, "select title from public.events")).map((r) => r.title)).toEqual(["Trip"]);
      const added = await world.as(SARA, "select * from public.save_event(null, $1, 'New', '', '', 'plan', '2030-01-02', null, 'Asia/Karachi', 'none', 'explicit')", [world.space]);
      expect(added[0].status).toBe("not_allowed");
    } finally {
      await world.db.close();
    }
  }, 120000);
});

describe("several sources", () => {
  it("keeps every source page of an event or a reminder", async () => {
    const a = await w.newSpread();
    const b = await w.newSpread();
    const ev = await saveEvent(AMNA, "Picnic", "2030-04-01", { space: w.space, pages: [a.amnaPage, b.amnaPage, a.amnaPage] });
    const rem = await saveReminder(AMNA, "Buy food", "2030-04-01 08:00", { space: w.space, pages: [a.amnaPage, b.amnaPage] });
    expect((await w.db.query("select count(*)::int n from public.event_sources where event_id = $1", [ev.id])).rows).toEqual([{ n: 2 }]);
    expect((await w.db.query("select count(*)::int n from public.reminder_sources where reminder_id = $1", [rem.id])).rows).toEqual([{ n: 2 }]);
    expect(await saveEvent(AMNA, "Too many", "2030-04-02", { space: w.space, pages: Array.from({ length: 21 }, () => crypto.randomUUID()) })).toMatchObject({ status: "invalid" });
  });

  it("deletes the reminder or event when ANY contributing page is removed", async () => {
    const a = await w.newSpread();
    const b = await w.newSpread();
    await saveEvent(AMNA, "Trip", "2030-04-01", { space: w.space, pages: [a.amnaPage, b.amnaPage] });
    await saveReminder(AMNA, "Book tickets", "2030-04-01 08:00", { space: w.space, pages: [a.amnaPage, b.amnaPage] });
    await saveReminder(AMNA, "Unrelated", "2030-04-02 08:00", { space: w.space, pages: [a.amnaPage] });
    await w.call(AMNA, "public.remove_page($1)", [b.amnaPage]);
    expect(await titles(AMNA)).toEqual([]);
    expect(await seenReminders(AMNA)).toEqual(["Unrelated"]);
  });

  it("stays hidden from a member who cannot read ALL its source pages", async () => {
    const { amnaPage } = await w.newSpread();
    const reminder = await saveReminder(AMNA, "Mixed sources", "2030-04-01 08:00", { space: w.space, pages: [amnaPage, w.earlyPage] });
    const event = await saveEvent(AMNA, "Mixed event", "2030-04-01", { space: w.space, pages: [amnaPage, w.earlyPage] });
    expect([reminder.status, event.status]).toEqual(["ok", "ok"]);
    // Sara may read the new page but not the early one, so she sees neither.
    expect(await seenReminders(SARA)).toEqual([]);
    expect(await titles(SARA)).toEqual([]);
    expect(await seenReminders(AMNA)).toEqual(["Mixed sources"]);
    expect(await w.call(SARA, "public.complete_reminder($1, now())", [reminder.id])).toBe("not_found");
  });

  it("detaching removes every source, so the item outlives its pages", async () => {
    const a = await w.newSpread();
    const b = await w.newSpread();
    const rem = await saveReminder(AMNA, "Keep me", "2030-04-01 08:00", { space: w.space, pages: [a.amnaPage, b.amnaPage] });
    expect(await w.call(SARA, "public.detach_reminder_source($1)", [rem.id])).toBe("not_found");
    expect(await w.call(AMNA, "public.detach_reminder_source($1)", [rem.id])).toBe("ok");
    expect(await w.call(AMNA, "public.detach_reminder_source($1)", [rem.id])).toBe("nothing");
    await w.call(AMNA, "public.remove_page($1)", [a.amnaPage]);
    await w.call(AMNA, "public.remove_page($1)", [b.amnaPage]);
    expect(await seenReminders(AMNA)).toEqual(["Keep me"]);
  });

  it("keeps a reminder when memory permission is withdrawn, whichever source it was", async () => {
    const a = await w.newSpread();
    await w.as(AMNA, "select * from public.save_page($1, 'eA==', 'Picnic', 0)", [a.amnaPage]);
    await w.call(AMNA, "public.add_to_memories($1)", [a.amnaPage]);
    await saveReminder(AMNA, "Picnic", "2030-04-01 08:00", { space: w.space, pages: [a.amnaPage, w.earlyPage] });
    await w.call(AMNA, "public.remove_from_memories($1)", [a.amnaPage]);
    expect(await seenReminders(AMNA)).toEqual(["Picnic"]);
  });
});

describe("migration safety", () => {
  it("copies existing reminder sources into the new table and keeps all reminders", async () => {
    const files = (await import("./schema")).allMigrations().filter((f) => f < "20261202010000");
    const old = await bookWorld(files);
    try {
      const { amnaPage } = await old.newSpread();
      await old.as(AMNA, "select * from public.save_reminder(null, $1, 'Old style', '', '2030-01-01 09:00', 'Asia/Karachi', 'none', null, $2)", [old.space, amnaPage]);
      await old.as(AMNA, "select * from public.save_reminder(null, null, 'Personal', '', '2030-01-02 09:00', 'Asia/Karachi', 'none')");
      const { readFileSync } = await import("node:fs");
      await old.db.exec(readFileSync("supabase/migrations/20261202010000_events_and_sources.sql", "utf8"));
      expect((await old.db.query("select count(*)::int n from public.reminders")).rows).toEqual([{ n: 2 }]);
      expect((await old.db.query("select page_id from public.reminder_sources")).rows).toEqual([{ page_id: amnaPage }]);
      expect((await old.db.query("select 1 from information_schema.columns where table_name = 'reminders' and column_name = 'source_page_id'")).rows).toEqual([]);
    } finally {
      await old.db.close();
    }
  }, 120000);
});
