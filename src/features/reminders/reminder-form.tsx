"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { saveReminder, type ReminderState } from "./actions";
import { REPEAT_LABELS, REPEATS, type Repeat } from "./schemas";

export type ReminderDefaults = {
  id?: string;
  space?: string;
  title?: string;
  notes?: string;
  date?: string;
  time?: string;
  timezone?: string;
  repeat?: Repeat;
  sourceEntry?: string;
};

export function ReminderForm({ spaces, values = {} }: { spaces: { id: string; name: string }[]; values?: ReminderDefaults }) {
  const [state, action, pending] = useActionState<ReminderState, FormData>(saveReminder, {});
  const zone = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const editing = Boolean(values.id);

  // A new reminder means the time where the person is; an edit keeps its own zone.
  useEffect(() => {
    if (zone.current && !values.timezone) zone.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  });
  useEffect(() => {
    if (state.saved) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="sheet flex flex-col gap-3">
      <h2>{editing ? "Edit reminder" : "New reminder"}</h2>
      <input type="hidden" name="id" value={values.id ?? ""} />
      <input type="hidden" name="source_entry" value={values.sourceEntry ?? ""} />
      <input ref={zone} type="hidden" name="timezone" defaultValue={values.timezone ?? "Asia/Karachi"} />
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">What to remember</span>
        <input className="input" name="title" required maxLength={200} defaultValue={values.title} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Date</span>
          <input className="input" type="date" name="date" required defaultValue={values.date} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Time</span>
          <input className="input" type="time" name="time" required defaultValue={values.time ?? "09:00"} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Repeat</span>
        <select className="input" name="repeat" defaultValue={values.repeat ?? "none"}>
          {REPEATS.map((repeat) => <option key={repeat} value={repeat}>{REPEAT_LABELS[repeat]}</option>)}
        </select>
      </label>
      {editing || values.sourceEntry ? (
        <input type="hidden" name="space" value={values.space ?? ""} />
      ) : (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Who is it for</span>
          <select className="input" name="space" defaultValue={values.space ?? ""}>
            <option value="">Only me</option>
            {spaces.map((space) => <option key={space.id} value={space.id}>Everyone in {space.name}</option>)}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Notes (optional)</span>
        <textarea className="input" name="notes" maxLength={2000} defaultValue={values.notes} />
      </label>
      {values.sourceEntry && <p className="text-sm text-muted">Linked to your diary entry. Only you will see the link.</p>}
      <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
      <p role="status" className="text-sm text-plum empty:hidden">{state.saved ? "Reminder saved." : ""}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={pending}>{pending ? "Saving..." : editing ? "Save changes" : "Add reminder"}</button>
        {editing && <Link href="/reminders" className="link">Cancel</Link>}
      </div>
    </form>
  );
}
