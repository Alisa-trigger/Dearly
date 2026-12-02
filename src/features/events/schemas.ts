import { z } from "zod";
import { REPEATS } from "@/features/reminders/schemas";

export const CATEGORIES = ["birthday", "anniversary", "exam", "deadline", "appointment", "plan", "milestone", "other"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Record<Category, string> = {
  birthday: "Birthday", anniversary: "Anniversary", exam: "Exam", deadline: "Deadline",
  appointment: "Appointment", plan: "Plan", milestone: "Milestone", other: "Other",
};

/** When a reminder for an event may be added at the same moment. Never added unless chosen. */
export const REMIND = ["none", "same_day", "day_before", "week_before"] as const;
export type Remind = (typeof REMIND)[number];
export const REMIND_LABELS: Record<Remind, string> = {
  none: "No reminder", same_day: "Remind me that day", day_before: "Remind me the day before", week_before: "Remind me a week before",
};

const optionalId = z.union([z.literal(""), z.uuid()]).default("").transform((value) => value || null);

export const eventSchema = z.object({
  id: optionalId,
  space: optionalId,
  title: z.string().trim().min(1, "Give the event a title.").max(200, "The title is too long."),
  description: z.string().trim().max(2000, "The description is too long.").default(""),
  location: z.string().trim().max(200, "The location is too long.").default(""),
  category: z.enum(CATEGORIES),
  date: z.iso.date("Choose a date."),
  time: z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid time.")]).default("").transform((value) => value || null),
  timezone: z.string().min(1).max(64),
  repeat: z.enum(REPEATS),
  basis: z.enum(["explicit", "inferred"]).default("explicit"),
  source_entries: z.array(z.uuid()).max(20).default([]),
  source_pages: z.array(z.uuid()).max(20).default([]),
  remind: z.enum(REMIND).default("none"),
});

/** A form can carry several sources under one name, which Object.fromEntries would drop. */
export function eventForm(formData: FormData) {
  return { ...Object.fromEntries(formData), source_entries: formData.getAll("source_entries"), source_pages: formData.getAll("source_pages") };
}

export const EVENT_MESSAGES: Record<string, string> = {
  duplicate: "You already have this event.",
  invalid: "Check the title, date and time.",
  limit: "There are too many events here. Delete some first.",
  not_allowed: "You cannot add an event there.",
  not_found: "That event is not available to change.",
  nothing: "There is nothing to change.",
};
export const eventMessage = (status: string) => EVENT_MESSAGES[status] ?? "That did not work. Please try again.";
