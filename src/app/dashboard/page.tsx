import Link from "next/link";
import { lookBack } from "@/features/diary/data";
import { listOccurrences } from "@/features/events/data";
import { categoryLabel, groupByDay, isCelebration, relativeDay, shiftDate, formatTime } from "@/features/events/format";
import { formatEntryDate } from "@/features/diary/format";
import { getMyProfile, listInvitations, listSpaces } from "@/features/people/data";
import { ReceivedInvitation } from "@/features/people/invitation-card";
import { listReceived } from "@/features/letters/data";
import { listReminders } from "@/features/reminders/data";
import { formatDue, groupReminders } from "@/features/reminders/format";
import { ReminderNotifier } from "@/features/reminders/notifier";

const SPINES = ["bg-rose-ink", "bg-taupe", "bg-plum-dark"];

function Book({ href, title, note, tone }: { href: string; title: string; note: string; tone: string }) {
  return (
    <li>
      <Link
        href={href}
        className={`flex h-48 w-36 flex-col justify-between border-2 border-edge p-4 text-ivory shadow-[inset_8px_0_0_#0000002a,5px_5px_0_var(--color-edge)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 ${tone}`}
      >
        <span className="font-display text-xl leading-tight font-semibold break-words">{title}</span>
        <span className="text-sm opacity-85">{note}</span>
      </Link>
    </li>
  );
}

export default async function DashboardPage() {
  const profile = await getMyProfile();
  const [spaces, invitations] = profile.usernamesReady
    ? await Promise.all([listSpaces(), listInvitations()])
    : [[], []];
  const now = new Date();
  const todayDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(now);
  const events = await listOccurrences(todayDate, shiftDate(todayDate, 30));
  const letters = await listReceived();
  const unopenedLetters = letters.items.filter((letter) => !letter.opened_at).length;
  const reminders = await listReminders();
  const { overdue, upcoming } = groupReminders(reminders.items, now);
  const next = [...overdue, ...upcoming.filter((item) => Date.parse(item.due_at) - now.getTime() < 14 * 86_400_000)].slice(0, 5);
  const memories = await lookBack(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(now));
  const pending = invitations.filter((item) => item.direction === "received" && item.status === "pending");
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Karachi" });

  return (
    <>
      <p className="tag">{today.format(new Date())}</p>
      <h1>Welcome{profile.displayName ? `, ${profile.displayName}` : ""}</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <section>
          <h2>Your books</h2>
          <ul className="mt-4 flex flex-wrap gap-5">
            <Book href="/diary" title="My Diary" note="Only you" tone="bg-plum" />
            {spaces.map((space, index) => (
              <Book
                key={space.id}
                href={`/spaces/${space.id}`}
                title={space.name}
                note={space.mine ? "Created by you" : "Shared with you"}
                tone={SPINES[index % SPINES.length]}
              />
            ))}
          </ul>
          <p className="mt-4"><Link href="/people" className="link">Create a space or invite someone</Link></p>
          {letters.ready && unopenedLetters > 0 && (
            <p role="status" className="notice mt-6">
              You have {unopenedLetters === 1 ? "a letter" : `${unopenedLetters} letters`} waiting. <Link href="/letters" className="link">Open {unopenedLetters === 1 ? "it" : "them"}</Link>
            </p>
          )}
          {events.ready && (
            <section aria-label="Upcoming events" className="mt-8">
              <h2>Upcoming events</h2>
              {events.items.length === 0 && (
                <p className="mt-2 text-muted">
                  No events in the next 30 days. <Link href="/events" className="link">Add your first event</Link>: a birthday, an exam, a plan.
                </p>
              )}
              {groupByDay(events.items.slice(0, 40)).slice(0, 6).map((day) => (
                <div key={day.date} className="mt-3">
                  <p className="tag">{relativeDay(day.date, todayDate)}</p>
                  {day.items.map((event) => (
                    <div key={`${event.event_id}:${event.on_date}`} className="rule-row">
                      <Link href="/events" className="link break-words">
                        {isCelebration(event.category) ? "🎂 " : ""}{event.title}
                      </Link>
                      <span className="flex flex-wrap gap-1">
                        <span className="tag">{formatTime(event.starts_at)}</span>
                        <span className="tag">{categoryLabel(event.category)}</span>
                        <span className="tag">{event.space_id ? event.space_name ?? "Shared" : "Only you"}</span>
                      </span>
                    </div>
                  ))}
                </div>
              ))}
              <p className="mt-2"><Link href="/events" className="link">All events and calendar</Link></p>
            </section>
          )}
          {memories.length > 0 && (
            <section aria-label="Look back" className="mt-8">
              <h2>Look back</h2>
              <p className="text-sm text-muted">From your private diary. Only you see this.</p>
              {memories.map((memory) => (
                <div key={memory.id} className="rule-row">
                  <span>
                    <Link href={`/diary/${memory.id}`} className="link">{memory.title ?? "Untitled"}</Link>
                    <span className="line-clamp-2 text-sm text-muted">{memory.body_text.slice(0, 200)}</span>
                  </span>
                  <span className="tag">{memory.label} · {formatEntryDate(memory.entry_date)}</span>
                </div>
              ))}
            </section>
          )}
        </section>
        <div>
        {reminders.ready && (
          <section aria-label="Reminders" className="mb-8">
            <h2>Coming up</h2>
            {next.length === 0 && <p className="mt-2 text-muted">No reminders in the next two weeks.</p>}
            {next.map((item) => (
              <div key={item.id} className="rule-row">
                <Link href="/reminders" className="link break-words">{item.title}</Link>
                <span className="tag">{overdue.includes(item) ? "Overdue · " : ""}{formatDue(item.due_at, item.timezone)}</span>
              </div>
            ))}
            <p className="mt-2"><Link href="/reminders" className="link">All reminders</Link></p>
            <ReminderNotifier items={upcoming} />
          </section>
        )}
        <section>
          <h2>Invitations</h2>
          {pending.length === 0 && <p className="mt-2 text-muted">Nothing waiting for you.</p>}
          {pending.map((invitation) => (
            <ReceivedInvitation key={invitation.id} invitation={invitation} />
          ))}
        </section>
        </div>
      </div>
    </>
  );
}
