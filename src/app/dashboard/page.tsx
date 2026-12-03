import Link from "next/link";
import { listEntries, lookBack } from "@/features/diary/data";
import { listOccurrences } from "@/features/events/data";
import { categoryLabel, groupByDay, isCelebration, relativeDay, shiftDate, formatTime } from "@/features/events/format";
import { formatEntryDate } from "@/features/diary/format";
import { getMyProfile, listInvitations, listSpaces } from "@/features/people/data";
import { ReceivedInvitation } from "@/features/people/invitation-card";
import { listReceived } from "@/features/letters/data";
import { listReminders } from "@/features/reminders/data";
import { formatDue, groupReminders } from "@/features/reminders/format";
import { ReminderNotifier } from "@/features/reminders/notifier";
import { listDiaryPhotos } from "@/features/media/data";
import { DayArt } from "@/features/today/art";
import { promptFor, streak, weekOf } from "@/features/today/days";
import { WritePage } from "@/features/today/write-page";

const part = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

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
  const entries = await listEntries();
  const written = new Set(entries.map((entry) => entry.entry_date));
  const latest = entries[0];
  const photo = latest ? (await listDiaryPhotos(latest.id).catch(() => ({ photos: [] }))).photos[0] : undefined;
  const dates = [...written].filter((date) => date < todayDate).slice(0, 6);
  const run = streak(written, todayDate);

  const todays = entries.filter((entry) => entry.entry_date === todayDate);

  return (
    <>
      <h1 className="sr-only">Welcome{profile.displayName ? `, ${profile.displayName}` : ""}</h1>

      <div className="today">
        <nav aria-label="Your days" className="today-rail">
          <span className="today-date on">Today<b>{part(todayDate, { day: "numeric" })}</b>{part(todayDate, { month: "short" })}</span>
          {dates.map((date) => {
            const entry = entries.find((item) => item.entry_date === date)!;
            return (
              <Link key={date} href={`/diary/${entry.id}`} className="today-date">
                {part(date, { weekday: "short" })}<b>{part(date, { day: "numeric" })}</b>{part(date, { month: "short" })}
              </Link>
            );
          })}
        </nav>

        <div className="today-book">
          <section className="today-page" aria-label="Today">
            <div className="flex items-center gap-3">
              <span className="today-sun" aria-hidden="true">☀</span>
              <p className="today-muted">{part(todayDate, { weekday: "long" })}<br />{part(todayDate, { day: "numeric", month: "long", year: "numeric" })}</p>
              {profile.displayName && <p className="ml-auto today-muted">Hello, {profile.displayName}</p>}
            </div>
            <figure className="today-frame">
              {photo ? (
                // A signed, short-lived link to the person's own file.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.url} alt={photo.caption || "A photo from your latest page"} />
              ) : (
                <DayArt />
              )}
            </figure>
            <p className="today-muted text-center">{photo ? photo.caption || latest?.title || "From your latest page" : "Somewhere the whole world is flowers"}</p>
            <ol className="today-week" aria-label="This week">
              {weekOf(todayDate).map((date) => (
                <li key={date} className={date === todayDate ? "now" : written.has(date) ? "done" : ""}>
                  {part(date, { weekday: "short" })}
                  <span>{part(date, { day: "numeric" })}</span>
                  {written.has(date) && <span className="sr-only">written</span>}
                </li>
              ))}
            </ol>
            <p className="text-center">
              <strong>{run === 1 ? "1 day in a row" : `${run} days in a row`}</strong>
              <br />
              <span className="today-muted">{run ? "Lovely. A line is enough." : "Today is a good day to start."}</span>
            </p>
          </section>

          <span className="today-rings" aria-hidden="true"><i /><i /><i /></span>

          <section className="today-page" aria-label="Write today">
            {todays.length > 0 && (
              <p className="today-muted">
                Written today: {todays.map((entry) => <Link key={entry.id} href={`/diary/${entry.id}`} className="link mr-2">{entry.title ?? "Untitled"}</Link>)}
              </p>
            )}
            <WritePage today={todayDate} first={promptFor(todayDate)} />
          </section>
        </div>
      </div>

      <div className="today-tray">
        {letters.ready && unopenedLetters > 0 && (
          <section className="today-slip" aria-label="Letters">
            <h2>Waiting for you</h2>
            <p role="status" className="mt-2">
              You have {unopenedLetters === 1 ? "a letter" : `${unopenedLetters} letters`} waiting. <Link href="/letters" className="link">Open {unopenedLetters === 1 ? "it" : "them"}</Link>
            </p>
          </section>
        )}
        {pending.length > 0 && (
          <section className="today-slip" aria-label="Invitations">
            <h2>Invitations</h2>
            {pending.map((invitation) => <ReceivedInvitation key={invitation.id} invitation={invitation} />)}
          </section>
        )}
        <section className="today-slip" aria-label="Your people">
          <h2>Together</h2>
          {spaces.length === 0 && <p className="mt-2 today-muted">No shared space yet.</p>}
          {spaces.map((space) => (
            <p key={space.id} className="mt-2"><Link href={`/our-diary/${space.id}`} className="link break-words">{space.name}</Link></p>
          ))}
          <p className="mt-3 text-sm"><Link href="/people" className="link">Create a space or invite someone</Link></p>
        </section>
        {events.ready && (
          <section className="today-slip" aria-label="Upcoming events">
            <h2>Upcoming events</h2>
            {events.items.length === 0 && <p className="mt-2 today-muted">No events in the next 30 days.</p>}
            {groupByDay(events.items.slice(0, 12)).slice(0, 4).map((day) => (
              <div key={day.date} className="mt-2">
                <p className="today-muted">{relativeDay(day.date, todayDate)}</p>
                {day.items.map((event) => (
                  <p key={`${event.event_id}:${event.on_date}`}>
                    <Link href="/events" className="link break-words">{isCelebration(event.category) ? "🎂 " : ""}{event.title}</Link>
                    <span className="today-muted"> · {formatTime(event.starts_at)} · {categoryLabel(event.category)} · {event.space_id ? event.space_name ?? "Shared" : "Only you"}</span>
                  </p>
                ))}
              </div>
            ))}
            <p className="mt-3 text-sm"><Link href="/events" className="link">All events and calendar</Link></p>
          </section>
        )}
        {reminders.ready && (
          <section className="today-slip" aria-label="Reminders">
            <h2>Reminders</h2>
            {next.length === 0 && <p className="mt-2 today-muted">No reminders in the next two weeks.</p>}
            {next.map((item) => (
              <p key={item.id} className="mt-2">
                <Link href="/reminders" className="link break-words">{item.title}</Link>
                <span className="today-muted"> · {overdue.includes(item) ? "Overdue · " : ""}{formatDue(item.due_at, item.timezone)}</span>
              </p>
            ))}
            <p className="mt-3 text-sm"><Link href="/reminders" className="link">All reminders</Link></p>
            <ReminderNotifier items={upcoming} />
          </section>
        )}
        {memories.length > 0 && (
          <section className="today-slip" aria-label="Look back">
            <h2>Look back</h2>
            <p className="today-muted">From your private diary. Only you see this.</p>
            {memories.map((memory) => (
              <p key={memory.id} className="mt-2">
                <Link href={`/diary/${memory.id}`} className="link">{memory.title ?? "Untitled"}</Link>
                <span className="today-muted"> · {memory.label} · {formatEntryDate(memory.entry_date)}</span>
              </p>
            ))}
            <p className="mt-3 text-sm"><Link href="/memory-lane" className="link">Walk down Memory Lane</Link></p>
          </section>
        )}
        <section className="today-slip" aria-label="Companion">
          <h2>Companion</h2>
          <p className="mt-2"><Link href="/companion" className="link">Ask about something you wrote</Link></p>
          <p className="mt-2"><Link href="/try-ai" className="link">Try Dearly AI with a sample world</Link></p>
          <p className="mt-2"><Link href="/letters/new" className="link">Write something you have not said</Link></p>
        </section>
      </div>
    </>
  );
}
