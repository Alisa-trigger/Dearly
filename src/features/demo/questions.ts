/**
 * The questions a visitor can ask. The browser sends only an id, never text, so nothing a
 * visitor types can reach the AI. Safe to import from client components.
 */
export type DemoAgent = "personal" | "shared";
export type DemoQuestion = { id: string; agent: DemoAgent; text: string; shows: string };

export const DEMO_QUESTIONS: readonly DemoQuestion[] = [
  { id: "p-bread", agent: "personal", shows: "A story across months", text: "How did my cardamom bread go, from the first try until now?" },
  { id: "p-lakeside", agent: "personal", shows: "Finding a milestone", text: "When did I find out I got into Lakeside art school, and who did I tell first?" },
  { id: "p-hunza", agent: "personal", shows: "Remembering a trip", text: "What happened on the Hunza trip?" },
  { id: "p-support", agent: "personal", shows: "What helped before", text: "What helped me the last time I felt lonely at Lakeside?" },
  { id: "p-coming", agent: "personal", shows: "Events and reminders", text: "What is coming up for me in the next few weeks?" },
  { id: "p-unknown", agent: "personal", shows: "It will not make things up", text: "What did I write about learning to drive?" },
  { id: "s-trip", agent: "shared", shows: "A shared promise", text: "What did we agree about trips, and where is next?" },
  { id: "s-market", agent: "shared", shows: "Two sides of one day", text: "How did each of us remember the day at the market steps?" },
  { id: "s-visit", agent: "shared", shows: "Shared plans", text: "When is Noor coming to visit, and what for?" },
  { id: "s-quiet", agent: "shared", shows: "Understanding Cards", text: "How can Noor support Mira when she goes quiet?" },
  { id: "s-private", agent: "shared", shows: "The privacy boundary", text: "Is Mira secretly worried about moving away from Noor?" },
];

export const demoQuestion = (id: unknown) => DEMO_QUESTIONS.find((question) => question.id === id);
