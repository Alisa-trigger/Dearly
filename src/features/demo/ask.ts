/**
 * Runs the two existing agents over the sample world. This module takes no database client,
 * session or user id, so there is no way for it to reach a real person's data. Keep it that
 * way: ask.test.ts walks its imports and fails if a data-access module appears.
 */
import type { DiaryEntry, DiaryStore } from "@/features/companion/core/diary-store";
import type { ModelClient } from "@/features/companion/core/model";
import { askPersonalAgent, SHARED, type Source } from "@/features/companion/core/personal-agent";
import type { CardSource, Planner } from "@/features/companion/core/planner-tools";
import type { DemoQuestion } from "./questions";
import { PRIVATE_PAGES, SAMPLE_EVENTS, SAMPLE_REMINDERS, SAMPLE_TODAY, SHARED_CARDS, SHARED_PAGES } from "./world";

export type DemoAnswer = { reply: string; sources: Source[]; cards: CardSource[] };

/** Read-only, and hands out copies so nothing can change the sample for the next visitor. */
export function sampleStore(pages: readonly DiaryEntry[]): DiaryStore {
  const copy = (entry: DiaryEntry) => ({ ...entry, tags: [...entry.tags] });
  return {
    async list({ from, to }) {
      return pages
        .filter((entry) => (!from || entry.entry_date >= from) && (!to || entry.entry_date <= to))
        .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
        .map(copy);
    },
    async get(id) {
      const found = pages.find((entry) => entry.id === id);
      return found ? copy(found) : null;
    },
  };
}

const personalPlanner: Planner = {
  reminders: async () => SAMPLE_REMINDERS.map((item) => ({ ...item })),
  events: async () => SAMPLE_EVENTS.map((item) => ({ ...item })),
};

/** As in a real space: shared cards, and none of one person's own events or reminders. */
const sharedPlanner: Planner = {
  reminders: async () => [],
  events: async () => [],
  cards: async () => SHARED_CARDS.map((card) => ({ ...card })),
};

export async function askSample(question: DemoQuestion, model: ModelClient): Promise<DemoAnswer> {
  const shared = question.agent === "shared";
  const answer = await askPersonalAgent({
    question: question.text,
    today: SAMPLE_TODAY,
    store: sampleStore(shared ? SHARED_PAGES : PRIVATE_PAGES),
    model,
    persona: shared ? SHARED : undefined,
    planner: shared ? sharedPlanner : personalPlanner,
  });
  // Suggested events and reminders are dropped: saving one would put sample text in a real account.
  return { reply: answer.reply, sources: answer.sources, cards: answer.cards ?? [] };
}
