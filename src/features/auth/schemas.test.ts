import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./errors";
import { loginSchema, registerSchema, updatePasswordSchema } from "./schemas";

describe("auth input validation", () => {
  it("normalises email", () => {
    expect(loginSchema.parse({ email: "  A@Example.com ", password: "x" }).email).toBe("a@example.com");
  });

  it("rejects bad registration input", () => {
    const good = { username: "ada_l", displayName: "Ada", email: "ada@example.com", password: "long-enough" };
    expect(registerSchema.safeParse(good).success).toBe(true);
    expect(registerSchema.safeParse({ ...good, displayName: "  " }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, email: "nope" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, username: "a b" }).success).toBe(false);
  });

  it("requires matching passwords", () => {
    expect(updatePasswordSchema.safeParse({ password: "long-enough", confirmPassword: "different1" }).success).toBe(false);
  });

  it("does not leak provider errors", () => {
    expect(authErrorMessage("unexpected_internal_thing")).toBe("Something went wrong. Please try again.");
  });
});
