/**
 * Everything a person can choose for their companion. Adding a form, accessory, expression or
 * trait means adding one line here (and its drawing in creature.tsx); nothing else changes.
 */
export const BODIES = [
  { id: "round", label: "Round" },
  { id: "egg", label: "Egg" },
  { id: "squish", label: "Squish" },
] as const;

export const SPECIES = [
  { id: "chick", label: "Chick", nose: "beak", ears: "none", tail: "none", wings: "small", body: "round", colors: { body: "#ffe27a", cheeks: "#f7c9b6" } },
  { id: "kitten", label: "Kitten", nose: "button", ears: "pointy", tail: "long", wings: "none", body: "round", colors: { body: "#f4c28f", cheeks: "#f2a7a7" } },
  { id: "bunny", label: "Bunny", nose: "button", ears: "long", tail: "small", wings: "none", body: "egg", colors: { body: "#f3ecef", cheeks: "#f4b6c2" } },
  { id: "bear", label: "Bear", nose: "snout", ears: "round", tail: "small", wings: "none", body: "squish", colors: { body: "#c99a6b", cheeks: "#e9a08f" } },
  { id: "dragon", label: "Dragon", nose: "button", ears: "horns", tail: "curl", wings: "big", body: "egg", colors: { body: "#a9d9a0", cheeks: "#f2b6a0" } },
] as const;

export const EARS = ["none", "round", "pointy", "long", "horns"] as const;
export const TAILS = ["none", "small", "long", "curl"] as const;
export const WINGS = ["none", "small", "big"] as const;
export const MARKINGS = ["none", "spots", "stripes", "belly", "mask"] as const;
export const EYES = ["dot", "sparkle", "sleepy", "wink"] as const;
export const HATS = ["none", "beanie", "party", "wizard", "crown"] as const;
export const GLASSES = ["none", "round", "sunglasses"] as const;
export const NECKS = ["none", "bow", "scarf", "bell"] as const;

export const EXPRESSIONS = ["neutral", "happy", "sleepy", "sad", "angry", "surprised", "thinking"] as const;
export type Expression = (typeof EXPRESSIONS)[number];

/** Accessories that are earned. The number is how many diary entries the person has written. */
export const UNLOCKS: Record<string, number> = { sunglasses: 3, wizard: 5, scarf: 2, crown: 10 };
export const unlockedBy = (item: string, entries: number) => entries >= (UNLOCKS[item] ?? 0);

export const PALETTE = {
  body: ["#ffe27a", "#f4c28f", "#f3ecef", "#c99a6b", "#a9d9a0", "#bcd7f2", "#d9c2f0", "#f2a7a7", "#5a4a52"],
  outline: ["#7a3b1d", "#4a2a42", "#2f2a33", "#2d5a45", "#b34a6a"],
  cheeks: ["#f7c9b6", "#f2a7a7", "#f4b6c2", "#f6d58a", "#c7d9f7"],
  accent: ["#f28c28", "#633b58", "#d94f6a", "#3b8f6b", "#3b6fb3", "#e6b422"],
} as const;

export const TRAITS = {
  personality: { label: "Personality", options: ["gentle", "curious", "playful", "quiet", "energetic", "thoughtful", "mischievous"] },
  energy: { label: "Energy", options: ["calm", "energetic", "sleepy"] },
  communication: { label: "Communication", options: ["talkative", "reserved", "thoughtful"] },
  behaviour: { label: "Behaviour", options: ["observant", "encouraging", "mischievous"] },
} as const;
export type TraitGroup = keyof typeof TRAITS;
