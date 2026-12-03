import { describe, expect, it } from "vitest";
import { promptFor, PROMPTS, streak, weekOf } from "./days";

describe("Today book dates", () => {
  it("shows Monday to Sunday, across a month change", () => {
    expect(weekOf("2026-12-03")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weekOf("2026-12-06")[0]).toBe("2026-11-30");
  });
  it("counts days in a row without punishing an unwritten today", () => {
    expect(streak(["2026-12-03", "2026-12-02", "2026-12-01", "2026-11-29"], "2026-12-03")).toBe(3);
    expect(streak(["2026-12-02", "2026-12-01"], "2026-12-03")).toBe(2);
    expect(streak(["2026-12-01"], "2026-12-03")).toBe(0);
    expect(streak([], "2026-12-03")).toBe(0);
  });
  it("always picks a prompt from the list", () => {
    expect(PROMPTS[promptFor("2026-12-03")]).toBeTruthy();
    expect(promptFor("2026-12-03")).not.toBe(promptFor("2026-12-04"));
  });
});
