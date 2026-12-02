import { z } from "zod";

export const CHOICES = ["delete", "keep"] as const;

/** There is deliberately no default choice: the person must pick one. */
export const deleteAccountSchema = z.object({
  choice: z.enum(CHOICES, { error: "Choose what happens to what you wrote in shared spaces." }),
  confirm: z.literal("DELETE", { error: "Type DELETE to confirm." }),
  password: z.string().min(1, "Enter your password."),
});

export type Preview = {
  diary_entries: number; letters_written: number; letters_received: number; cards: number; personal_events: number;
  personal_reminders: number; shared_pages: number; shared_events_and_reminders: number; spaces_deleted: string[]; spaces_closed: string[];
};
