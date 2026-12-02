import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { getEntry } from "@/features/diary/data";
import { addEventReminder, deleteEvent, detachEvent } from "@/features/events/actions";
import { eventDetails, listOccurrences, type EventDetail } from "@/features/events/data";
import { EventForm } from "@/features/events/event-form";
import {
  categoryLabel, formatDay, formatTime, groupByDay, lastDayOf, monthGrid, monthLabel, monthOf, relativeDay, shiftDate, shiftMonth,
  type Occurrence,
} from "@/features/events/format";
import { CATEGORIES, CATEGORY_LABELS, eventMessage, REMIND, REMIND_LABELS } from "@/features/events/schemas";
import { listSpaces } from "@/features/people/data";
import { REPEAT_LABELS, type Repeat } from "@/features/reminders/schemas";
import { requireUser } from "@/lib/auth/require-user";

const OK: Record<string, string> = {
  saved: "Event saved.", deleted: "Event deleted.", detached: "Detached. It now stays even if its source is deleted.",
  reminded: "Reminder added.",
};

type Search = { view?: string; month?: string; category?: string; scope?: string; past?: string; edit?: string; entry?: string; ok?: string; problem?: string };

const todayInKarachi = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

function link(base: Search, change: Partial<Search>) {
  const next = { ...base, ...change, ok: undefined, problem: undefined, edit: change.edit };
  const query = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
  return `/events${query.size ? `?${query}` : ""}`;
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const { view = "agenda", category, scope = "all", past, edit, entry, ok, problem } = search;
  const { userId } = await requireUser();
  const today = todayInKarachi();
  const month = /^\d{4}-\d{2}$/.test(search.month ?? "") ? search.month! : monthOf(today);
  const spaces = await listSpaces();
  const filter = { category: CATEGORIES.includes(category as never) ? category : null, space: spaces.some((s) => s.id === scope) ? scope : null };

  const range = view === "month" ? [`${month}-01`, lastDayOf(month)] : past ? [shiftDate(today, -180), shiftDate(today, -1)] : [today, shiftDate(today, 180)];
  const { ready, items: raw } = await listOccurrences(range[0], range[1], filter);
  if (!ready) {
    return (
      <div className="sheet">
        <h1>Events are not set up yet</h1>
        <p className="mt-2 text-muted">The database update for events has not been applied.</p>
      </div>
    );
  }
  // "Only me" hides shared events; a space shows only that space.
  const items = scope === "me" ? raw.filter((o) => !o.space_id) : raw;
  const details = await eventDetails([...new Set(items.map((o) => o.event_id))].concat(edit ? [edit] : []));
  const editing = edit ? details.get(edit) : undefined;
  const source = !editing && entry ? await getEntry(entry) : null;
  const canManage = (event: EventDetail | undefined, o: Occurrence) =>
    Boolean(event && (event.owner_id === userId || (o.space_id && (event.created_by === userId || spaces.find((s) => s.id === o.space_id)?.mine))));

  const row = (o: Occurrence) => {
    const event = details.get(o.event_id);
    return (
      <li key={`${o.event_id}:${o.on_date}`} className="border-b-2 border-edge py-3">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-bold break-words">{o.title}</span>
          <span className="tag">{categoryLabel(o.category)}</span>
          <span className="tag">{o.space_id ? o.space_name ?? "Shared" : "Only you"}</span>
          {o.date_basis === "inferred" && <span className="tag">Date worked out</span>}
        </p>
        <p className="text-sm text-muted">
          {formatTime(o.starts_at)}
          {o.location && ` · ${o.location}`}
          {o.repeat !== "none" && ` · ${REPEAT_LABELS[o.repeat as Repeat]}`}
          {o.space_id && ` · added by ${o.created_by_username ? `@${o.created_by_username}` : "a former member"}`}
        </p>
        {event?.description && <p className="mt-1 text-sm break-words whitespace-pre-wrap">{event.description}</p>}
        {event && event.sources.length > 0 && (
          <p className="mt-1 text-sm">
            From:{" "}
            {event.sources.map((s, i) => (
              <span key={s.href}>{i > 0 && ", "}<Link href={s.href} className="link">{s.label}</Link></span>
            ))}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-start gap-3">
          <Link href="/reminders" className="text-sm font-semibold">{o.reminder_count === 1 ? "1 reminder" : `${o.reminder_count} reminders`}</Link>
          <details>
            <summary className="link cursor-pointer list-none text-sm">Add a reminder</summary>
            <form action={addEventReminder} className="mt-2 flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={o.event_id} />
              <input type="hidden" name="timezone" value={o.timezone} />
              <select className="input !w-auto" name="when" defaultValue="day_before">
                {REMIND.filter((r) => r !== "none").map((r) => <option key={r} value={r}>{REMIND_LABELS[r]}</option>)}
              </select>
              <SubmitButton className="btn-outline">Add reminder</SubmitButton>
            </form>
          </details>
          {canManage(event, o) && (
            <>
              <Link href={link(search, { edit: o.event_id })} className="link text-sm">Edit</Link>
              {event && event.sources.length > 0 && (
                <form action={detachEvent}>
                  <input type="hidden" name="id" value={o.event_id} />
                  <button className="link cursor-pointer text-sm">Keep it independently</button>
                </form>
              )}
              <details>
                <summary className="link cursor-pointer list-none text-sm">Delete</summary>
                <form action={deleteEvent} className="mt-2">
                  <input type="hidden" name="id" value={o.event_id} />
                  <p className="mb-2 text-sm">
                    Delete this event{o.repeat !== "none" && " and all its repeats"}?
                    {o.reminder_count > 0 && ` Its ${o.reminder_count === 1 ? "reminder is" : `${o.reminder_count} reminders are`} deleted too.`}
                  </p>
                  <button className="btn">Yes, delete it</button>
                </form>
              </details>
            </>
          )}
        </div>
      </li>
    );
  };

  const days = groupByDay(items, Boolean(past) && view !== "month");
  return (
    <>
      {ok && OK[ok] && <p role="status" className="notice mb-4">{OK[ok]}</p>}
      {problem && <p role="alert" className="mb-4 font-semibold text-red-700">{eventMessage(problem)}</p>}
      <h1>Events</h1>

      <nav aria-label="View" className="mt-3 flex flex-wrap items-center gap-2">
        <Link href={link(search, { view: undefined, past: undefined })} className={view !== "month" && !past ? "btn" : "btn-outline"}>Coming up</Link>
        <Link href={link(search, { view: "month", month })} className={view === "month" ? "btn" : "btn-outline"}>Calendar</Link>
        <Link href={link(search, { view: undefined, past: "1" })} className={view !== "month" && past ? "btn" : "btn-outline"}>Past events</Link>
      </nav>
      <form className="mt-3 flex flex-wrap items-end gap-3" aria-label="Filter">
        {view === "month" && <input type="hidden" name="view" value="month" />}
        {view === "month" && <input type="hidden" name="month" value={month} />}
        {past && <input type="hidden" name="past" value="1" />}
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Kind</span>
          <select className="input !w-auto" name="category" defaultValue={filter.category ?? ""}>
            <option value="">All kinds</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Whose</span>
          <select className="input !w-auto" name="scope" defaultValue={scope}>
            <option value="all">Mine and shared</option>
            <option value="me">Only mine</option>
            {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <button className="btn-outline">Filter</button>
      </form>

      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          {view === "month" ? (
            <section aria-label="Calendar">
              <p className="flex flex-wrap items-center gap-3">
                <Link href={link(search, { month: shiftMonth(month, -1) })} className="btn-outline" aria-label="Earlier month">‹</Link>
                <strong className="font-display text-2xl">{monthLabel(month)}</strong>
                <Link href={link(search, { month: shiftMonth(month, 1) })} className="btn-outline" aria-label="Later month">›</Link>
              </p>
              <table className="mt-3 w-full table-fixed border-collapse border-2 border-edge text-sm">
                <thead>
                  <tr>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <th key={d} className="border-2 border-edge bg-blush p-1">{d}</th>)}</tr>
                </thead>
                <tbody>
                  {monthGrid(month).map((week, i) => (
                    <tr key={i}>
                      {week.map((cell, j) => (
                        <td key={j} className={`h-20 border-2 border-edge p-1 align-top ${cell.date === today ? "bg-blush" : "bg-paper"}`}>
                          {cell.date && (
                            <>
                              <span className="font-bold">{Number(cell.date.slice(8))}</span>
                              {items.filter((o) => o.on_date === cell.date).map((o) => (
                                <span key={o.event_id} className="block truncate text-xs" title={o.title}>{o.title}</span>
                              ))}
                            </>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <h2 className="mt-6">This month</h2>
            </section>
          ) : (
            <h2>{past ? "Past events" : "Coming up"}</h2>
          )}
          {days.length === 0 && (
            <p className="mt-2 text-muted">
              {past ? "No past events yet." : view === "month" ? "Nothing this month." : "Nothing coming up. Add your first event: a birthday, an exam, a plan."}
            </p>
          )}
          {days.map((day) => (
            <section key={day.date} aria-label={day.date} className="mt-4">
              <h3 className="flex flex-wrap items-baseline gap-2">
                {formatDay(day.date)} <span className="tag">{relativeDay(day.date, today)}</span>
              </h3>
              <ul>{day.items.map(row)}</ul>
            </section>
          ))}
        </div>
        <div>
          <EventForm
            key={editing?.id ?? entry ?? "new"}
            spaces={spaces}
            values={
              editing
                ? {
                    id: editing.id, space: editing.space_id ?? "", title: editing.title, description: editing.description,
                    location: editing.location, category: editing.category as never, date: editing.starts_on,
                    time: editing.starts_at?.slice(0, 5) ?? "", timezone: editing.timezone, repeat: editing.repeat as Repeat,
                    basis: editing.date_basis as never,
                  }
                : source
                  ? { title: source.title ?? "", sourceEntries: [source.id], date: source.entry_date }
                  : {}
            }
          />
        </div>
      </div>
    </>
  );
}
