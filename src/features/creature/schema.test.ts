import { describe, expect, it } from "vitest";
import { UNLOCKS } from "./parts";
import { companionSchema, defaultConfig, lockedItems, readCompanion } from "./schema";

describe("companion schema", () => {
  it("accepts a normal companion and rejects bad colours, names and choices", () => {
    const ok = { name: "Momo", species: "kitten", config: defaultConfig("kitten") };
    expect(companionSchema.safeParse(ok).success).toBe(true);
    expect(companionSchema.safeParse({ ...ok, name: "   " }).success).toBe(false);
    expect(companionSchema.safeParse({ ...ok, name: "x".repeat(25) }).success).toBe(false);
    expect(companionSchema.safeParse({ ...ok, species: "unicorn" }).success).toBe(false);
    expect(companionSchema.safeParse({ ...ok, config: { ...ok.config, colors: { ...ok.config.colors, body: "red" } } }).success).toBe(false);
    expect(companionSchema.safeParse({ ...ok, config: { ...ok.config, hat: "<script>" } }).success).toBe(false);
    expect(companionSchema.safeParse({ ...ok, config: { ...ok.config, traits: { personality: "evil" } } }).success).toBe(false);
  });
});

describe("unlockable accessories", () => {
  it("are refused until enough entries are written, then allowed", () => {
    const config = { ...defaultConfig("chick"), hat: "crown" as const, glasses: "sunglasses" as const };
    expect(lockedItems(config, 0)).toEqual(["crown", "sunglasses"]);
    expect(lockedItems(config, UNLOCKS.sunglasses)).toEqual(["crown"]);
    expect(lockedItems(config, UNLOCKS.crown)).toEqual([]);
  });
  it("never lock items that need no unlocking", () => {
    expect(lockedItems(defaultConfig("bear"), 0)).toEqual([]);
  });
});

describe("readCompanion", () => {
  it("falls back to a valid look when a stored companion no longer fits the catalogue", () => {
    const read = readCompanion({ name: "Old", species: "retired_species", config: { hat: "gone" } });
    expect(read.species).toBe("chick");
    expect(companionSchema.safeParse(read).success).toBe(true);
  });
  it("restores a saved companion exactly", () => {
    const saved = { name: "Pip", species: "bunny", config: { ...defaultConfig("bunny"), wings: "big" as const } };
    expect(readCompanion(saved)).toEqual(saved);
  });
});
