import { describe, expect, it } from "vitest";
import { daysBetween, groupByDay, lastDayOf, monthGrid, relativeDay, reminderMoment, shiftDate, shiftMonth } from "./format";
import { eventForm, eventSchema } from "./schemas";

describe("event dates", () => {
  it("shifts calendar dates without time zone surprises", () => {
    expect(shiftDate("2030-03-01", -1)).toBe("2030-02-28");
    expect(shiftDate("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2026-12-02", "2026-12-25")).toBe(23);
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(lastDayOf("2028-02")).toBe("2028-02-29");
  });

  it("describes a day relative to today", () => {
    const today = "2026-12-02";
    expect([relativeDay("2026-12-02", today), relativeDay("2026-12-03", today), relativeDay("2026-12-09", today), relativeDay("2026-11-30", today)])
      .toEqual(["Today", "Tomorrow", "In 7 days", "2 days ago"]);
  });

  it("groups by day in either direction", () => {
    const items = [{ on_date: "2030-01-02", n: 1 }, { on_date: "2030-01-01", n: 2 }, { on_date: "2030-01-02", n: 3 }];
    expect(groupByDay(items).map((g) => [g.date, g.items.length])).toEqual([["2030-01-01", 1], ["2030-01-02", 2]]);
    expect(groupByDay(items, true).map((g) => g.date)).toEqual(["2030-01-02", "2030-01-01"]);
  });

  it("lays a month out in weeks starting on Monday", () => {
    const grid = monthGrid("2026-12"); // 1 December 2026 is a Tuesday
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0].map((c) => c.date)).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(grid.flat().filter((c) => c.date).length).toBe(31);
  });

  it("places a reminder relative to the event, at 09:00 for an all-day event", () => {
    expect(reminderMoment("2030-03-01", null, "day_before")).toEqual({ date: "2030-02-28", time: "09:00" });
    expect(reminderMoment("2030-03-10", "14:30:00", "week_before")).toEqual({ date: "2030-03-03", time: "14:30" });
    expect(reminderMoment("2030-03-10", "14:30", "same_day")).toEqual({ date: "2030-03-10", time: "14:30" });
  });
});

describe("event input", () => {
  const good = { title: " Sister's birthday ", category: "birthday", date: "2030-03-12", timezone: "Asia/Karachi", repeat: "yearly" };

  it("cleans a valid event; no time means all day; no reminder unless chosen", () => {
    expect(eventSchema.parse({ ...good, time: "", space: "" })).toMatchObject({ title: "Sister's birthday", time: null, space: null, remind: "none", basis: "explicit", source_pages: [] });
  });

  it.each([{ title: " " }, { category: "party" }, { date: "next friday" }, { time: "25:00" }, { repeat: "hourly" }, { basis: "guess" }, { remind: "always" }, { space: "1 or 1=1" }])("rejects %o", (change) => {
    expect(eventSchema.safeParse({ ...good, ...change }).success).toBe(false);
  });

  it("keeps every source from a form, and caps them", () => {
    const form = new FormData();
    form.append("source_pages", "00000000-0000-4000-8000-000000000001");
    form.append("source_pages", "00000000-0000-4000-8000-000000000002");
    expect(eventSchema.parse({ ...good, ...eventForm(form) }).source_pages).toHaveLength(2);
    const many = Array.from({ length: 21 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    expect(eventSchema.safeParse({ ...good, source_pages: many }).success).toBe(false);
  });
});
