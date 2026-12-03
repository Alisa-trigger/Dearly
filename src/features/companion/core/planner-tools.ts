/**
 * The agents' tools for reminders and events. Reading is limited to what the reader was
 * built with. Proposing only describes something: saving always needs the person's own click.
 */
import { z } from "zod";
import { CATEGORIES } from "@/features/events/schemas";
import { REPEATS } from "@/features/reminders/schemas";
import type { ToolDeclaration } from "./model";

export type ReminderItem = { title: string; when: string; repeat: string; status: string };
export type EventItem = { title: string; next: string | null; time: string | null; category: string; repeat: string; location: string; date_basis: string };
/** An Understanding Card the asker may read: their own, or one shared with them or their space. */
export type CardItem = { id: string; from: string; kind: string; prompt: string; answer: string; sharing: string };
export type CardSource = { id: string; from: string; prompt: string };
export type Planner = {
  reminders(): Promise<ReminderItem[]>;
  events(today: string): Promise<EventItem[]>;
  /** Present only for agents that may read Understanding Cards. */
  cards?(): Promise<CardItem[]>;
};

const common = {
  title: z.string().trim().min(1).max(200),
  date: z.iso.date(),
  repeat: z.enum(REPEATS).default("none"),
  // Every source it came from, so withdrawing any one of them is noticed.
  source_ids: z.array(z.string()).max(20).default([]),
};
const reminderShape = z.object({ ...common, time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("09:00") });
const eventShape = z.object({
  ...common,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().default(null),
  category: z.enum(CATEGORIES).default("other"),
  basis: z.enum(["explicit", "inferred"]).default("inferred"),
});

export type ReminderProposal = { kind: "reminder"; title: string; date: string; time: string; repeat: (typeof REPEATS)[number]; sourceIds: string[] };
export type EventProposal = {
  kind: "event"; title: string; date: string; time: string | null; category: (typeof CATEGORIES)[number];
  repeat: (typeof REPEATS)[number]; basis: "explicit" | "inferred"; sourceIds: string[];
};
export type Proposal = ReminderProposal | EventProposal;

/** Returns null for anything malformed. A source is kept only if a tool returned it. */
export function makeProposal(kind: "reminder" | "event", args: Record<string, unknown>, seen: (id: string) => boolean): Proposal | null {
  const parsed = (kind === "reminder" ? reminderShape : eventShape).safeParse(args);
  if (!parsed.success) return null;
  const { source_ids, ...rest } = parsed.data;
  const sourceIds = [...new Set(source_ids.filter(seen))];
  return kind === "reminder"
    ? { kind, ...(rest as Omit<ReminderProposal, "kind" | "sourceIds">), sourceIds }
    : { kind, ...(rest as Omit<EventProposal, "kind" | "sourceIds">), sourceIds };
}

export const CARD_RULES = `
- For a question about how to support, reach, comfort or understand someone, or what they like or need, call list_understanding_cards before answering, even if diary pages were already given.
- list_understanding_cards shows what people chose to tell others about themselves. Each card is the owner's own words. It lists only cards you are allowed to use: someone's own, or ones they shared on purpose.
- When you use a card, say whose it is and what it says, then mark anything that is your own idea as a suggestion. Add its id to source_ids.
- Never diagnose, never guess someone's feelings, personality or intentions, and never treat a missing card as a fact. If nothing relevant is shared, say so.
- Do not reveal anything beyond what the cards say.`;

export const PLANNER_RULES = `
- list_reminders and list_events show what is already saved. Use them for questions about what is coming up.
- To suggest an event or a reminder, or when asked to set one, call propose_event or propose_reminder, then answer. It is only shown to the person, who saves it with a button. Never say it has been saved.
- An event is something happening on a day (a birthday, an exam). A reminder is a nudge at a time. Suggest an event for the thing itself, and a reminder only if asked for a nudge.
- Propose only dates the person asked for or the text states. If the day is unclear, ask, and do not propose. Set basis to explicit only when the text names the day or month; use inferred for words like "next Friday".
- Give source_ids for every page or entry it came from.
- Do not suggest what is already saved.`;

const base = {
  title: { type: "string" },
  date: { type: "string", description: "YYYY-MM-DD" },
  time: { type: "string", description: "HH:MM, 24 hour" },
  repeat: { type: "string", enum: [...REPEATS] },
  source_ids: { type: "array", items: { type: "string" }, description: "Ids of every entry or page it came from" },
};

export const CARD_TOOLS: ToolDeclaration[] = [
  { name: "list_understanding_cards", description: "List the Understanding Cards you may use, with whose they are.", parametersJsonSchema: { type: "object", properties: {} } },
];

export const PLANNER_TOOLS: ToolDeclaration[] = [
  { name: "list_reminders", description: "List saved reminders.", parametersJsonSchema: { type: "object", properties: {} } },
  { name: "list_events", description: "List saved events with their next date.", parametersJsonSchema: { type: "object", properties: {} } },
  {
    name: "propose_event",
    description: "Show the person an event they may choose to save. Does not save anything.",
    parametersJsonSchema: {
      type: "object",
      properties: { ...base, category: { type: "string", enum: [...CATEGORIES] }, basis: { type: "string", enum: ["explicit", "inferred"] } },
      required: ["title", "date", "category", "basis"],
    },
  },
  {
    name: "propose_reminder",
    description: "Show the person a reminder they may choose to save. Does not save anything.",
    parametersJsonSchema: { type: "object", properties: base, required: ["title", "date"] },
  },
];
