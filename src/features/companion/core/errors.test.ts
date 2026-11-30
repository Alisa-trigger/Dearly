import { describe, expect, it } from "vitest";
import { aiErrorMessage } from "./errors";

const apiError = (status: number, message: string) => Object.assign(new Error(message), { status });

describe("AI error messages", () => {
  it("says when AI is not switched on", () => {
    expect(aiErrorMessage(apiError(403, '{"reason":"BILLING_DISABLED"}'))).toMatch(/not switched on/);
  });

  it("distinguishes a usage limit from other failures", () => {
    expect(aiErrorMessage(apiError(429, "RESOURCE_EXHAUSTED"))).toMatch(/limit/);
    expect(aiErrorMessage(apiError(403, "PERMISSION_DENIED"))).toMatch(/could not answer/);
    expect(aiErrorMessage(new Error("deadline"))).toMatch(/could not answer/);
    expect(aiErrorMessage(undefined)).toMatch(/could not answer/);
  });

  it("never repeats what the service said", () => {
    expect(aiErrorMessage(apiError(500, "secret diary words"))).not.toContain("secret");
  });
});
