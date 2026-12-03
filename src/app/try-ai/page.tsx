import type { Metadata } from "next";
import { AskPanel } from "@/features/demo/ask-panel";
import { PRIVATE_PAGES, SAMPLE_EVENTS, SHARED_CARDS, SHARED_PAGES } from "@/features/demo/world";
import { requireUser } from "@/lib/auth/require-user";

export const metadata: Metadata = { title: "Try Dearly AI" };
// Model calls can take a while.
export const maxDuration = 300;

const day = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export default async function TryAiPage() {
  await requireUser();

  return (
    <div className="grid gap-8">
      <header>
        <p className="tag">sample memory world</p>
        <h1 className="mt-2">Try Dearly AI</h1>
        <p className="mt-2 max-w-2xl">
          Step into a year of Mira&apos;s life: art school, Nani&apos;s kitchen, a kitten called Biscuit, and a
          shared diary with their best friend Noor. Ask a question, then follow the answer back to the pages.
        </p>
      </header>

      <aside className="demo-note" aria-label="Privacy notice">
        <h2 className="text-lg">This is a fictional demonstration</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          <li>Mira, Noor, their family and everything below are invented.</li>
          <li>Only this sample is sent to Google&apos;s Gemini free service, which may keep and review what it receives.</li>
          <li>Your diary, letters, photos, shared spaces and account details are never read or sent here.</li>
          <li>The sample is read-only, and you can only ask the suggested questions. There are daily limits.</li>
          <li>AI answers can be wrong. Check them against the pages.</li>
        </ul>
      </aside>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <AskPanel agent="personal" title="Ask as Mira" intro="Personal AI Agent. It reads Mira's private diary, events and reminders." />
        <AskPanel agent="shared" title="Ask in Our Diary" intro="Shared Memory Agent. It reads only shared pages and shared cards, never a private diary." />
      </div>

      <section aria-labelledby="mira-diary">
        <h2 id="mira-diary">Mira&apos;s private diary</h2>
        <ul className="mt-3 grid gap-4 sm:grid-cols-2">
          {PRIVATE_PAGES.map((page) => (
            <li key={page.id} id={page.id} className="demo-page">
              <p className="lane-date">{day(page.entry_date)}{page.mood ? ` · ${page.mood}` : ""}</p>
              <h3 className="text-lg">{page.title}</h3>
              <p className="mt-1 text-sm">{page.body_text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="our-diary">
        <h2 id="our-diary">Our Diary: Mira and Noor</h2>
        <ul className="demo-book mt-3">
          {SHARED_PAGES.map((page) => (
            <li key={page.id} id={page.id} className="demo-page">
              <p className="lane-date">{day(page.entry_date)}</p>
              <h3 className="text-lg">{page.title}</h3>
              <p className="mt-1 text-sm">{page.body_text}</p>
            </li>
          ))}
        </ul>
        <h3 className="mt-5 text-lg">Understanding Cards they shared</h3>
        <ul className="mt-2 grid gap-3 sm:grid-cols-3">
          {SHARED_CARDS.map((card) => (
            <li key={card.id} className="demo-page">
              <p className="lane-date">@{card.from}</p>
              <p className="text-sm font-bold">{card.prompt}</p>
              <p className="mt-1 text-sm">{card.answer}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="coming">
        <h2 id="coming">Mira&apos;s milestones and coming days</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {SAMPLE_EVENTS.map((event) => (
            <li key={event.title} className="demo-page">
              <p className="lane-date">{event.next ? day(event.next) : ""} · {event.category}</p>
              <p className="font-bold">{event.title}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
