import { describe, expect, it } from "vitest";
import { attemptAllowed } from "./limits";

describe("attempt limit", () => {
  it("allows a few attempts, then refuses, then allows again once the window passes", () => {
    const key = `k-${Math.random()}`;
    const results = Array.from({ length: 5 }, (_, i) => attemptAllowed(key, 3, 60_000, 1000 + i));
    expect(results).toEqual([true, true, true, false, false]);
    expect(attemptAllowed(key, 3, 60_000, 1000 + 61_000)).toBe(true);
  });

  it("counts each key separately", () => {
    expect(attemptAllowed("a-key", 1, 60_000, 5)).toBe(true);
    expect(attemptAllowed("a-key", 1, 60_000, 6)).toBe(false);
    expect(attemptAllowed("another-key", 1, 60_000, 6)).toBe(true);
  });
});
