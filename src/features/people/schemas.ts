import { z } from "zod";

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => value.replace(/^@/, ""))
  .pipe(z.string().regex(/^[a-z][a-z0-9_]{2,19}$/, "Usernames are 3 to 20 letters, numbers or _, starting with a letter."));

export const spaceName = z.string().trim().min(1, "Give the space a name.").max(80, "That name is too long.");

export const invitationInput = z.object({
  spaceId: z.uuid("Choose a space."),
  username,
  // Only an explicit "all" shares earlier pages.
  history: z.enum(["new", "all"]).default("new"),
});

export const invitationAnswer = z.enum(["accept", "decline"]);

export const uuid = z.uuid();
