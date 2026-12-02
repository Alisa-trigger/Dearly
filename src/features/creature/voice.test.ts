import { describe, expect, it } from "vitest";
import { freshPace, mayTalk, react, soonWhat, spoke, toneOf } from "./voice";

describe("tone", () => {
  it("follows the personality, then behaviour, then falls back to gentle", () => {
    expect(toneOf({ personality: "playful" })).toBe("playful");
    expect(toneOf({ personality: "energetic" })).toBe("playful");
    expect(toneOf({ behaviour: "encouraging" })).toBe("encouraging");
    expect(toneOf({})).toBe("gentle");
  });
});

describe("react", () => {
  it("sounds different for different traits", () => {
    const quiet = react("saved", { personality: "quiet" }, 0.1).line;
    const playful = react("saved", { personality: "playful" }, 0.1).line;
    expect(quiet).not.toBe(playful);
    expect(react("saved", { personality: "playful" }, 0.1).expression).toBe("surprised");
  });
  it("lets a reserved companion stay silent most of the time, and a talkative one speak", () => {
    expect(react("saved", { communication: "reserved" }, 0.6).line).toBeNull();
    expect(react("saved", { communication: "talkative" }, 0.6).line).not.toBeNull();
  });
  it("always answers when the person is just previewing", () => {
    expect(react("preview", { communication: "reserved" }, 0.99).line).not.toBeNull();
  });
  it("never repeats the line it just said", () => {
    const first = react("welcome", { personality: "gentle" }, 0.1).line;
    for (const roll of [0, 0.1, 0.3, 0.5, 0.65]) expect(react("welcome", { personality: "gentle" }, roll, { last: first }).line).not.toBe(first);
  });
  it("only ever mentions a count for upcoming events, never a title", () => {
    const line = react("soon", { personality: "gentle" }, 0.1, { what: soonWhat(2, 0)! }).line!;
    expect(line).toContain("2 things today");
  });
  it("falls asleep when sleepy and idle", () => {
    expect(react("idle", { energy: "sleepy" }, 0.1).expression).toBe("sleepy");
  });
});

describe("pace", () => {
  it("allows one line, then waits ninety seconds, and never says one moment twice in ten minutes", () => {
    let pace = freshPace();
    expect(mayTalk(pace, "saved", 1_000_000)).toBe(true);
    pace = spoke(pace, "saved", 1_000_000);
    expect(mayTalk(pace, "lane", 1_050_000)).toBe(false);
    expect(mayTalk(pace, "lane", 1_100_000)).toBe(true);
    expect(mayTalk(pace, "saved", 1_300_000)).toBe(false);
    expect(mayTalk(pace, "saved", 1_700_000)).toBe(true);
  });
  it("stops after six lines in a visit", () => {
    let pace = freshPace();
    for (let i = 0; i < 6; i++) pace = spoke(pace, "idle", i * 1_000_000);
    expect(mayTalk(pace, "welcome", 9_000_000)).toBe(false);
  });
});

describe("soonWhat", () => {
  it("is null with nothing coming", () => expect(soonWhat(0, 0)).toBeNull());
  it("counts today and tomorrow", () => expect(soonWhat(1, 3)).toBe("1 thing today and 3 things tomorrow"));
});
