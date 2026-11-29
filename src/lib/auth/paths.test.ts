import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isProtectedPath } from "./paths";

describe("route rules", () => {
  it("protects dashboard and account pages", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    for (const path of ["/diary/new", "/people", "/spaces/x", "/welcome/username", "/companion", "/our-diary/x"]) {
      expect(isProtectedPath(path)).toBe(true);
    }
    expect(isProtectedPath("/account/update-password")).toBe(true);
  });

  it("leaves public and auth routes open", () => {
    for (const path of ["/", "/login", "/auth/confirm", "/dashboards"]) {
      expect(isProtectedPath(path)).toBe(false);
    }
    expect(isGuestOnlyPath("/register")).toBe(true);
  });
});
