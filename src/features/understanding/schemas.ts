import { z } from "zod";

export const KINDS = ["communication", "appreciation", "upset", "dislikes", "favourites", "disagreements", "working_on", "understand", "other"] as const;
export type Kind = (typeof KINDS)[number];

/** The usual question for each kind, taken from the product's own examples. */
export const KIND_INFO: Record<Kind, { label: string; prompt: string }> = {
  communication: { label: "How I like to communicate", prompt: "How I prefer to be communicated with" },
  appreciation: { label: "Feeling appreciated", prompt: "What makes me feel appreciated" },
  upset: { label: "When I am upset", prompt: "What helps me when I am upset" },
  dislikes: { label: "Things I dislike", prompt: "Things I dislike" },
  favourites: { label: "My favourite things", prompt: "My favourite things" },
  disagreements: { label: "Disagreements", prompt: "How I prefer to resolve disagreements" },
  working_on: { label: "What I am working on", prompt: "What I am currently working on" },
  understand: { label: "Please understand", prompt: "Things I want people close to me to understand" },
  other: { label: "Something else", prompt: "" },
};

const optionalId = z.union([z.literal(""), z.uuid()]).default("").transform((value) => value || null);

export const cardSchema = z.object({
  id: optionalId,
  kind: z.enum(KINDS),
  prompt: z.string().trim().min(1, "Write the question this card answers.").max(200, "The question is too long."),
  answer: z.string().trim().min(1, "Write your answer.").max(2000, "The answer is too long (2,000 characters at most)."),
});

export const shareSchema = z
  .object({
    id: z.uuid(),
    username: z.string().trim().toLowerCase().max(40).default(""),
    space: optionalId,
  })
  .refine((v) => (v.username === "") !== (v.space === null), { message: "Choose one person or one space." });

export const CARD_MESSAGES: Record<string, string> = {
  invalid: "Check the question and the answer.",
  limit: "There are too many cards or shares. Delete some first.",
  not_found: "That card is not available.",
  not_eligible: "You can only share with people who share a space with you, or with a space you belong to.",
};
export const cardMessage = (status: string) => CARD_MESSAGES[status] ?? "That did not work. Please try again.";

export const OK_MESSAGES: Record<string, string> = {
  saved: "Card saved. It is private until you share it.",
  deleted: "Card deleted. Anything it was shared with can no longer see it.",
  shared: "Shared. You can stop at any time.",
  revoked: "Sharing stopped. They can no longer see this card.",
};
