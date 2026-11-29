import { describe, expect, it } from "vitest";
import { invitationAnswer, invitationInput, username } from "./schemas";

const space = "00000000-0000-4000-8000-00000000000a";

describe("invitation input", () => {
  it("normalises usernames", () => {
    expect(username.parse("  @Sara_K ")).toBe("sara_k");
    expect(username.safeParse("no spaces").success).toBe(false);
  });

  it("shares no history unless explicitly chosen", () => {
    expect(invitationInput.parse({ spaceId: space, username: "sara_k" }).history).toBe("new");
    expect(invitationInput.parse({ spaceId: space, username: "sara_k", history: "all" }).history).toBe("all");
    expect(invitationInput.safeParse({ spaceId: space, username: "sara_k", history: "yes" }).success).toBe(false);
  });
});

describe("invitation answer", () => {
  it("accepts only an explicit accept or decline", () => {
    expect(invitationAnswer.safeParse("accept").success).toBe(true);
    expect(invitationAnswer.safeParse("decline").success).toBe(true);
    for (const value of [null, undefined, "", " ", "true", "yes", "ACCEPT"]) {
      expect(invitationAnswer.safeParse(value).success).toBe(false);
    }
  });
});
