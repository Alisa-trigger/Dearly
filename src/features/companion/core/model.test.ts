import { describe, expect, it } from "vitest";
import { withRetry } from "./model";

describe("model retry", () => {
  const failing = (error: object, times: number) => {
    let calls = 0;
    return {
      call: async () => {
        if (++calls <= times) throw Object.assign(new Error("x"), error);
        return calls;
      },
      count: () => calls,
    };
  };

  it("retries once when the service is slow or unavailable", async () => {
    for (const error of [{ status: 504 }, { status: 503 }, { name: "AbortError" }]) {
      await expect(withRetry(failing(error, 1).call)).resolves.toBe(2);
    }
    const twice = failing({ status: 504 }, 2);
    await expect(withRetry(twice.call)).rejects.toThrow();
    expect(twice.count()).toBe(2);
  });

  it("does not retry refusals or quota errors", async () => {
    for (const status of [400, 403, 429]) {
      const once = failing({ status }, 1);
      await expect(withRetry(once.call)).rejects.toThrow();
      expect(once.count()).toBe(1);
    }
  });
});
