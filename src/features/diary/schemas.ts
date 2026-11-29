import { z } from "zod";

export const MOODS = ["Happy", "Calm", "Grateful", "Excited", "Tired", "Sad", "Anxious", "Angry"] as const;

const tags = z
  .string()
  .default("")
  .transform((value) => [...new Set(value.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))])
  .pipe(z.array(z.string().max(30, "Tags can be 30 characters at most.")).max(20, "Use 20 tags or fewer."));

export const entrySchema = z.object({
  title: z.string().trim().max(200, "The title is too long.").transform((value) => value || null),
  body_text: z
    .string()
    .trim()
    .min(1, "Write something before saving.")
    .max(50000, "This entry is too long (50,000 characters at most)."),
  entry_date: z.iso.date("Choose a valid date."),
  mood: z.union([z.literal(""), z.enum(MOODS)]).transform((value) => value || null),
  tags,
});

export const entryId = z.uuid();
