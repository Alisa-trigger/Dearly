import { z } from "zod";

const optionalId = z.union([z.literal(""), z.uuid()]).default("").transform((value) => value || null);

export const letterSchema = z.object({
  id: optionalId,
  to: z.string().trim().toLowerCase().max(40, "That username is too long.").default(""),
  subject: z.string().trim().max(200, "The subject is too long.").default(""),
  body: z.string().max(20000, "This letter is too long (20,000 characters at most).").default(""),
  intent: z.enum(["save", "send"]).default("save"),
  // Sending needs this, checked again on the server, after the person has seen a preview.
  confirm: z.string().optional(),
});

export const LETTER_MESSAGES: Record<string, string> = {
  not_eligible: "You can only write to yourself or to people who share a space with you.",
  locked: "A letter that has been sent cannot be changed.",
  no_recipient: "Choose who this letter is for before sending it.",
  empty: "Write something before sending.",
  already_sent: "This letter has already been sent.",
  rate_limited: "You are sending letters very quickly. Please wait a little.",
  invalid: "Check the subject and the text.",
  limit: "You have too many letters. Delete some first.",
  not_found: "That letter is not available.",
};
export const letterMessage = (status: string) => LETTER_MESSAGES[status] ?? "That did not work. Please try again.";

export const OK_MESSAGES: Record<string, string> = {
  sent: "Your letter was sent. It cannot be changed or taken back.",
  deleted: "Letter deleted.",
  saved: "Draft saved.",
};
