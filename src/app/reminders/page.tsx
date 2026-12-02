import Link from "next/link";
import { listSpaces } from "@/features/people/data";
import { completeReminder, deleteReminder, detachReminder, reopenReminder } from "@/features/reminders/actions";
import { listReminders, type Reminder } from "@/features/reminders/data";
import { formatDue, groupReminders, splitLocal } from "@/features/reminders/format";
import { ReminderNotifier } from "@/features/reminders/notifier";
import { ReminderForm } from "@/features/reminders/reminder-form";
import { REPEAT_LABELS, reminderMessage } from "@/features/reminders/schemas";
import { getEntry } from "@/features/diary/data";
import { SubmitButton } from "@/components/submit-button";

const DONE_MESSAGES: Record<string, string> = {
  saved: "Reminder saved.", completed: "Marked as done.", reopened: "Reopened.", deleted: "Reminder deleted.",
  detached: "Detached. It now stays even if the original is deleted.",
};

type Search = { edit?: string; from?: string; ok?: string; problem?: string };

export default async function RemindersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { edit, from, ok, problem } = await searchParams;
  const [{ ready, userId, items, history }, spaces] = await Promise.all([listReminders(), listSpaces()]);
  if (!ready) {
    return (
      <div className="sheet">
        <h1>Reminders are not set up yet</h1>
        <p className="mt-2 text-muted">The database update for reminders has not been applied.</p>
      </div>
    );
  }

  const groups = groupReminders(items, new Date());
  const spaceOf = new Map(spaces.map((space) => [space.id, space]));
  const editing = items.find((item) => item.id === edit);
  const source = !editing && from ? await getEntry(from) : null;
  const canManage = (item: Reminder) => item.owner_id === userId || item.created_by === userId || Boolean(item.space_id && spaceOf.get(item.space_id)?.mine);

  const row = (item: Reminder, overdue = false) => (
    <li key={item.id} className="border-b border-line py-3">
      <p className="font-semibold break-words">{item.title}</p>
      <p className={`text-sm ${overdue ? "text-red-700" : "text-muted"}`}>
        {overdue && "Overdue · "}
        {formatDue(item.due_at, item.timezone)} ({item.timezone})
        {item.repeat !== "none" && ` · ${REPEAT_LABELS[item.repeat]}`}
      </p>
      <p className="text-sm text-muted">
        {item.space_id ? `Shared with ${spaceOf.get(item.space_id)?.name ?? "a space"}` : "Only you"}
        {item.source_entry_id && (
          <> · <Link href={`/diary/${item.source_entry_id}`} className="link">From your diary</Link></>
        )}
        {item.source_page_ids.length > 0 && ` · From ${item.source_page_ids.length === 1 ? "a shared page" : `${item.source_page_ids.length} shared pages`}`}
        {item.event_id && <> · <Link href="/events" className="link">For an event</Link></>}
      </p>
      {(item.source_entry_id || item.source_page_ids.length > 0) && (
        <p className="text-sm text-muted">
          Deleted with {item.source_entry_id ? "that entry" : item.source_page_ids.length === 1 ? "that page" : "any of those pages"}.
          {canManage(item) && (
            <form action={detachReminder} className="ml-1 inline">
              <input type="hidden" name="id" value={item.id} />
              <button className="link cursor-pointer">Keep it independently</button>
            </form>
          )}
        </p>
      )}
      {item.notes && <p className="mt-1 text-sm break-words whitespace-pre-wrap">{item.notes}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {item.status === "active" ? (
          <form action={completeReminder}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="due" value={item.due_at} />
            <SubmitButton className="btn-outline">Done</SubmitButton>
          </form>
        ) : null}
        {(item.status === "done" || history.some((event) => event.reminder_id === item.id && !event.reopened_at)) && (
          <form action={reopenReminder}>
            <input type="hidden" name="id" value={item.id} />
            <button className="link cursor-pointer text-sm">{item.status === "done" ? "Reopen" : "Undo last done"}</button>
          </form>
        )}
        {canManage(item) && (
          <>
            <Link href={`/reminders?edit=${item.id}`} className="link text-sm">Edit</Link>
            <details>
              <summary className="link cursor-pointer list-none text-sm">Delete</summary>
              <form action={deleteReminder} className="mt-2">
                <input type="hidden" name="id" value={item.id} />
                <p className="mb-2 text-sm">Delete this reminder{item.repeat !== "none" && " and all its repeats"}?</p>
                <button className="btn">Yes, delete it</button>
              </form>
            </details>
          </>
        )}
      </div>
    </li>
  );

  return (
    <>
      {ok && DONE_MESSAGES[ok] && <p role="status" className="notice mb-4">{DONE_MESSAGES[ok]}</p>}
      {problem && <p role="alert" className="mb-4 text-red-700">{reminderMessage(problem)}</p>}
      <h1>Reminders</h1>
      <ReminderNotifier items={groups.upcoming} />
      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          {groups.overdue.length > 0 && (
            <section aria-label="Overdue">
              <h2>Overdue</h2>
              <ul>{groups.overdue.map((item) => row(item, true))}</ul>
            </section>
          )}
          <section aria-label="Upcoming" className="mt-6 first:mt-0">
            <h2>Upcoming</h2>
            {groups.upcoming.length === 0 && <p className="text-muted">Nothing coming up.</p>}
            <ul>{groups.upcoming.map((item) => row(item))}</ul>
          </section>
          {groups.done.length > 0 && (
            <section aria-label="Done" className="mt-6">
              <h2>Done</h2>
              <ul>{groups.done.map((item) => row(item))}</ul>
            </section>
          )}
          {history.length > 0 && (
            <details className="mt-6">
              <summary className="link cursor-pointer">History</summary>
              <ul className="mt-2">
                {history.map((event) => (
                  <li key={event.id} className="border-b border-line py-2 text-sm">
                    <strong>{items.find((item) => item.id === event.reminder_id)?.title}</strong> · done{" "}
                    {formatDue(event.completed_at, items.find((item) => item.id === event.reminder_id)?.timezone ?? "UTC")}
                    {event.reopened_at && " · reopened"}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        <div>
          <ReminderForm
            key={editing?.id ?? from ?? "new"}
            spaces={spaces}
            values={
              editing
                ? { id: editing.id, space: editing.space_id ?? "", title: editing.title, notes: editing.notes, ...splitLocal(editing.anchor_local), timezone: editing.timezone, repeat: editing.repeat }
                : source
                  ? { sourceEntry: source.id, title: source.title ?? "" }
                  : {}
            }
          />
        </div>
      </div>
    </>
  );
}
