import { listEntries, lookBack } from "@/features/diary/data";
import { formatEntryDate } from "@/features/diary/format";
import { listOccurrences } from "@/features/events/data";
import { categoryLabel, formatTime, relativeDay, shiftDate } from "@/features/events/format";
import { listMyLetters, listReceived } from "@/features/letters/data";
import { getMyProfile, listInvitations, listSpaces } from "@/features/people/data";
import { ReceivedInvitation } from "@/features/people/invitation-card";
import { listReminders } from "@/features/reminders/data";
import { formatDue, groupReminders } from "@/features/reminders/format";
import { ReminderNotifier } from "@/features/reminders/notifier";
import { Board, type BoardData } from "@/features/today/board/board";
import styles from "@/features/today/board/board.module.css";
import { promptFor, streak, weekOf } from "@/features/today/days";

const part = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const STICKERS = ["flower", "cup", "bread", "cat", "moon", "bag", "heart"] as const;

export default async function DashboardPage() {
  const now = new Date();
  const todayDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(now);
  const days = weekOf(todayDate);
  const profile = await getMyProfile();
  const [spaces, invitations] = profile.usernamesReady ? await Promise.all([listSpaces(), listInvitations()]) : [[], []];
  const [entries, occurrences, received, mine, reminders, memories] = await Promise.all([
    listEntries(),
    listOccurrences(days[0], shiftDate(todayDate, 30)),
    listReceived(),
    listMyLetters(),
    listReminders(),
    lookBack(todayDate),
  ]);
  const { overdue, upcoming } = groupReminders(reminders.items, now);
  const due = [...overdue, ...upcoming.filter((item) => Date.parse(item.due_at) - now.getTime() < 14 * 86_400_000)].slice(0, 5);
  const pending = invitations.filter((item) => item.direction === "received" && item.status === "pending");

  const data: BoardData = {
    name: profile.displayName ?? "",
    range: `${part(days[0], { day: "numeric", month: "long" })} to ${part(days[6], { day: "numeric", month: "long", year: "numeric" })}`,
    todayDate,
    prompt: promptFor(todayDate),
    run: streak(entries.map((entry) => entry.entry_date), todayDate),
    // One line for each day: what was written, otherwise what is planned.
    week: days.map((date, i) => {
      const entry = entries.find((item) => item.entry_date === date);
      const event = occurrences.items.find((item) => item.on_date === date);
      const today = date === todayDate;
      return {
        date,
        today,
        weekday: part(date, { weekday: "short" }).toLowerCase(),
        short: part(date, { day: "numeric", month: "short" }).toLowerCase(),
        title: entry ? entry.title || entry.body_text.slice(0, 80) : event ? event.title : today ? "a blank page, waiting" : "nothing here yet",
        href: entry ? `/diary/${entry.id}` : event ? "/events" : today ? "/diary/new" : date < todayDate ? "/diary/new" : "/events",
        tag: today ? "today" : entry ? "page" : event ? "plan" : "",
        sticker: STICKERS[i],
      };
    }),
    todays: entries.filter((entry) => entry.entry_date === todayDate).map((entry) => ({ key: entry.id, text: entry.title ?? "Untitled", href: `/diary/${entry.id}`, meta: "" })),
    events: occurrences.ready
      ? occurrences.items.filter((event) => event.on_date >= todayDate).slice(0, 12).map((event) => ({
          key: `${event.event_id}:${event.on_date}`,
          text: event.title,
          href: "/events",
          meta: `${relativeDay(event.on_date, todayDate)} · ${formatTime(event.starts_at)} · ${categoryLabel(event.category)} · ${event.space_id ? event.space_name ?? "Shared" : "Only you"}`,
        }))
      : null,
    reminders: reminders.ready
      ? due.map((item) => ({ key: item.id, text: item.title, href: "/reminders", meta: `${overdue.includes(item) ? "Overdue · " : ""}${formatDue(item.due_at, item.timezone)}` }))
      : null,
    spaces: spaces.map((space) => ({ key: space.id, text: space.name, href: `/our-diary/${space.id}`, meta: "" })),
    letters: received.items.filter((letter) => !letter.opened_at).length,
    memories: memories.map((memory) => ({ key: memory.id, text: memory.title ?? "Untitled", href: `/diary/${memory.id}`, meta: `${memory.label} · ${formatEntryDate(memory.entry_date)}` })),
    drafts: mine.items.filter((letter) => letter.status === "draft").slice(0, 3).map((letter) => ({
      key: letter.id,
      text: letter.subject || "Untitled letter",
      href: `/letters/${letter.id}`,
      meta: `draft saved · ${formatEntryDate(letter.updated_at.slice(0, 10))}`,
    })),
  };

  return (
    <Board
      data={data}
      invitations={
        pending.length > 0 && (
          <section className={`sheet ${styles.invites}`} aria-label="Invitations">
            <h2>Invitations</h2>
            {pending.map((invitation) => <ReceivedInvitation key={invitation.id} invitation={invitation} />)}
          </section>
        )
      }
      notifier={reminders.ready && <ReminderNotifier items={upcoming} />}
    />
  );
}
