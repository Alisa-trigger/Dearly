import { describe, expect, it } from "vitest";
import { allowCall } from "./limits";

describe("companion usage limit", () => {
  it("allows 8 a minute and 100 a day, per person", () => {
    const start = 1_000_000_000_000;
    const first = Array.from({ length: 10 }, (_, i) => allowCall("a", start + i));
    expect(first.filter(Boolean)).toHaveLength(8);
    expect(allowCall("b", start)).toBe(true);
    let total = 8;
    for (let minute = 1; minute <= 20; minute++) {
      for (let i = 0; i < 8; i++) if (allowCall("a", start + minute * 61_000 + i)) total++;
    }
    expect(total).toBe(100);
    expect(allowCall("a", start + 90_000_000)).toBe(true);
  });
});
