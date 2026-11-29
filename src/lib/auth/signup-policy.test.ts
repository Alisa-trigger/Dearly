import { describe, expect, it } from "vitest";
import { isSignupAllowed } from "./signup-policy";

describe("sign-up policy", () => {
  it("allows sign-up when email confirmation is on", () => {
    expect(isSignupAllowed(false, false)).toBe(true);
  });

  it("refuses unconfirmed sign-up unless explicitly allowed", () => {
    expect(isSignupAllowed(true, false)).toBe(false);
    expect(isSignupAllowed(true, true)).toBe(true);
  });

  it("refuses when the setting cannot be read", () => {
    expect(isSignupAllowed(null, true)).toBe(false);
  });
});
