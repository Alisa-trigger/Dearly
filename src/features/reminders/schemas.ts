import { z } from "zod";

export const REPEATS = ["none", "daily", "weekly", "monthly", "yearly"] as const;
export type Repeat = (typeof REPEATS)[number];
export const REPEAT_LABELS: Record<Repeat, string> = {
  none: "Does not repeat",
  daily: "Every day",
  weekly: "Every week",
  monthly: "Every month",
  yearly: "Every year",
};

const optionalId = z.union([z.literal(""), z.uuid()]).default("").transform((value) => value || null);

export const reminderSchema = z.object({
  id: optionalId,
  space: optionalId,
  title: z.string().trim().min(1, "Give the reminder a title.").max(200, "The title is too long."),
  notes: z.string().trim().max(2000, "The notes are too long.").default(""),
  date: z.iso.date("Choose a date."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time."),
  timezone: z.string().min(1).max(64),
  repeat: z.enum(REPEATS),
  source_entry: optionalId,
  source_pages: z.array(z.uuid()).max(20).default([]),
  event: optionalId,
});

/** A form can carry several source pages under one name. */
export const reminderForm = (formData: FormData) => ({ ...Object.fromEntries(formData), source_pages: formData.getAll("source_pages") });

/** What the database functions answer, in words for the person. */
export const REMINDER_MESSAGES: Record<string, string> = {
  duplicate: "You already have this reminder.",
  invalid: "Check the title, date and time.",
  limit: "There are too many reminders here. Delete some first.",
  not_allowed: "You cannot add a reminder there.",
  not_found: "That reminder is not available to change.",
  stale: "This reminder had already changed. The list is now up to date.",
  nothing: "There is nothing to change.",
};
export const reminderMessage = (status: string) => REMINDER_MESSAGES[status] ?? "That did not work. Please try again.";
