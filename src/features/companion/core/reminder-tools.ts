/**
 * The agents' reminder tools. Reading is limited to what the reader was built with;
 * proposing only describes a reminder. Saving always needs the person's own click.
 */
import { z } from "zod";
import { REPEATS } from "@/features/reminders/schemas";
import type { ToolDeclaration } from "./model";

export type ReminderItem = { title: string; when: string; repeat: string; status: string };
export type ReminderReader = { list(): Promise<ReminderItem[]> };

const shape = z.object({
  title: z.string().trim().min(1).max(200),
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("09:00"),
  repeat: z.enum(REPEATS).default("none"),
  source_id: z.string().optional(),
});

export type Proposal = { title: string; date: string; time: string; repeat: (typeof REPEATS)[number]; sourceId?: string };

/** Returns null for anything malformed. A source is kept only if a tool returned it. */
export function proposal(args: Record<string, unknown>, seen: (id: string) => boolean): Proposal | null {
  const parsed = shape.safeParse(args);
  if (!parsed.success) return null;
  const { source_id, ...rest } = parsed.data;
  return source_id && seen(source_id) ? { ...rest, sourceId: source_id } : rest;
}

export const REMINDER_RULES = `
- list_reminders shows the reminders already saved. Use it for questions about what is coming up.
- To suggest a reminder, or when asked to set one, call propose_reminder, then answer. It is only shown to the person; it is saved if they press the button. Never say it has been set or saved.
- Propose only dates that were asked for or that the entries state. If the day is unclear, ask.
- Give source_id whenever a page or entry is where it came from.`;

export const REMINDER_TOOLS: ToolDeclaration[] = [
  {
    name: "list_reminders",
    description: "List saved reminders.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "propose_reminder",
    description: "Show the person a reminder they may choose to save. Does not save anything.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        date: { type: "string", description: "YYYY-MM-DD" },
        time: { type: "string", description: "HH:MM, 24 hour. 09:00 if not said." },
        repeat: { type: "string", enum: [...REPEATS] },
        source_id: { type: "string", description: "Id of the entry it came from, if any" },
      },
      required: ["title", "date"],
    },
  },
];
