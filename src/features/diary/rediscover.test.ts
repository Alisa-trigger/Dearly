import { describe, expect, it } from "vitest";
import { rediscover } from "./rediscover";

const on = (...dates: string[]) => dates.map((entry_date) => ({ id: entry_date, entry_date }));

describe("looking back", () => {
  it("finds the same day in earlier years, newest first", () => {
    expect(rediscover(on("2024-11-30", "2025-11-30", "2025-11-29"), "2026-11-30").slice(0, 2)).toEqual([
      { id: "2025-11-30", label: "A year ago today" },
      { id: "2024-11-30", label: "2 years ago today" },
    ]);
  });

  it("finds a month ago and never repeats an entry", () => {
    const picks = rediscover(on("2026-10-30"), "2026-11-30");
    expect(picks).toEqual([{ id: "2026-10-30", label: "A month ago today" }]);
  });

  it("shows nothing for recent, future or no entries", () => {
    expect(rediscover(on("2026-11-29", "2026-11-30", "2027-01-01"), "2026-11-30")).toEqual([]);
    expect(rediscover([], "2026-11-30")).toEqual([]);
  });

  it("offers the same older entry all day", () => {
    const entries = on("2026-01-01", "2026-02-02", "2026-03-03");
    expect(rediscover(entries, "2026-11-30")).toEqual(rediscover(entries, "2026-11-30"));
    expect(rediscover(entries, "2026-11-30")[0].label).toBe("From a while ago");
  });
});
