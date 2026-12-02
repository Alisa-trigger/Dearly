import { z } from "zod";
import { BODIES, EARS, EYES, GLASSES, HATS, MARKINGS, NECKS, SPECIES, TAILS, TRAITS, UNLOCKS, WINGS } from "./parts";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour.");
const oneOf = <T extends readonly string[]>(list: T) => z.enum(list as unknown as [string, ...string[]]) as unknown as z.ZodType<T[number]>;
const trait = (group: keyof typeof TRAITS) => oneOf(TRAITS[group].options).optional();

export const speciesIds = SPECIES.map((s) => s.id);
export const appearanceSchema = z.object({
  body: oneOf(BODIES.map((b) => b.id)),
  colors: z.object({ body: hex, outline: hex, cheeks: hex, accent: hex }),
  ears: oneOf(EARS), tail: oneOf(TAILS), wings: oneOf(WINGS), marking: oneOf(MARKINGS), eyes: oneOf(EYES),
  hat: oneOf(HATS), glasses: oneOf(GLASSES), neck: oneOf(NECKS),
  traits: z.object({ personality: trait("personality"), energy: trait("energy"), communication: trait("communication"), behaviour: trait("behaviour") }),
});
export type CreatureConfig = z.infer<typeof appearanceSchema>;

export const companionSchema = z.object({
  name: z.string().trim().min(1, "Give your companion a name.").max(24, "That name is too long."),
  species: oneOf(speciesIds),
  config: appearanceSchema,
});
export type Companion = z.infer<typeof companionSchema>;

export function defaultConfig(species: string): CreatureConfig {
  const s = SPECIES.find((x) => x.id === species) ?? SPECIES[0];
  return {
    body: s.body, colors: { body: s.colors.body, outline: "#7a3b1d", cheeks: s.colors.cheeks, accent: "#f28c28" },
    ears: s.ears, tail: s.tail, wings: s.wings, marking: "none", eyes: "dot", hat: "none", glasses: "none", neck: "none",
    traits: {},
  };
}

/** Accessories the person has not earned yet; the server refuses to save them. */
export function lockedItems(config: CreatureConfig, entries: number): string[] {
  return [config.hat, config.glasses, config.neck].filter((item) => item in UNLOCKS && entries < UNLOCKS[item]);
}

/** Reads a stored companion, falling back to defaults for anything that no longer fits the catalogue. */
export function readCompanion(row: { name: string; species: string; config: unknown }): Companion {
  const parsed = appearanceSchema.safeParse(row.config);
  const species = (speciesIds.includes(row.species as never) ? row.species : "chick") as Companion["species"];
  return { name: row.name, species, config: parsed.success ? parsed.data : defaultConfig(species) };
}
