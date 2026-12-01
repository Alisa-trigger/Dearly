import { describe, expect, it } from "vitest";
import { formatDue, groupReminders, splitLocal } from "./format";
import { reminderSchema } from "./schemas";

const item = (id: string, due_at: string, status = "active") => ({ id, due_at, status });

describe("reminder grouping", () => {
  it("separates overdue, upcoming and done, in date order", () => {
    const groups = groupReminders(
      [item("later", "2030-02-01T00:00:00Z"), item("late", "2020-01-01T00:00:00Z"), item("soon", "2030-01-01T00:00:00Z"), item("old", "2019-01-01T00:00:00Z", "done")],
      new Date("2026-12-01T00:00:00Z"),
    );
    expect(groups.overdue.map((r) => r.id)).toEqual(["late"]);
    expect(groups.upcoming.map((r) => r.id)).toEqual(["soon", "later"]);
    expect(groups.done.map((r) => r.id)).toEqual(["old"]);
  });

  it("writes the time in the reminder's zone and splits local values", () => {
    expect(formatDue("2030-01-01T04:00:00Z", "Asia/Karachi")).toContain("09:00");
    expect(splitLocal("2030-01-31T09:05:00")).toEqual({ date: "2030-01-31", time: "09:05" });
  });
});

describe("reminder input", () => {
  const good = { title: " Call ", date: "2030-01-01", time: "09:00", timezone: "Asia/Karachi", repeat: "none" };

  it("cleans a valid reminder and treats empty links as none", () => {
    expect(reminderSchema.parse({ ...good, space: "", id: "" })).toMatchObject({ title: "Call", space: null, id: null, source_entry: null });
  });

  it.each([{ title: " " }, { date: "tomorrow" }, { time: "25:00" }, { repeat: "hourly" }, { space: "1 or 1=1" }])("rejects %o", (change) => {
    expect(reminderSchema.safeParse({ ...good, ...change }).success).toBe(false);
  });
});
