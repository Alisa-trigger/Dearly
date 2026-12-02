import { describe, expect, it } from "vitest";
import type { Occurrence } from "@/features/events/format";
import { buildLane, excerptOf, yearsToOffer } from "./lane";

const occ = (on_date: string, title: string, category: Occurrence["category"] = "other"): Occurrence => ({
  event_id: title, on_date, starts_at: null, title, category, repeat: "none", date_basis: "explicit", location: "", description: "",
  timezone: "Asia/Karachi", space_id: null, space_name: null, created_by_username: null, source_count: 0, reminder_count: 0,
});

describe("buildLane", () => {
  it("groups by month, newest first, milestones before events before entries on one day", () => {
    const lane = buildLane(
      [{ kind: "entry", date: "2026-03-05", id: "e1", title: "A walk", excerpt: "x" }],
      [occ("2026-03-05", "Dinner"), occ("2026-03-05", "We met", "milestone"), occ("2026-01-02", "Exam")],
    );
    expect(lane.map((m) => m.month)).toEqual(["2026-03", "2026-01"]);
    expect(lane[0].items.map((i) => (i.kind === "entry" ? i.title : i.occurrence.title))).toEqual(["We met", "Dinner", "A walk"]);
  });
  it("is empty when there is nothing", () => expect(buildLane([], [])).toEqual([]));
});

describe("excerptOf", () => {
  it("flattens whitespace and shortens long text", () => {
    expect(excerptOf("a\n\n  b")).toBe("a b");
    expect(excerptOf("x".repeat(300))).toHaveLength(141);
  });
});

describe("yearsToOffer", () => {
  it("lists years from now back to the oldest memory", () => expect(yearsToOffer("2024-06-01", 2026)).toEqual([2026, 2025, 2024]));
  it("offers only this year with nothing saved", () => expect(yearsToOffer(null, 2026)).toEqual([2026]));
});
