"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { REPEAT_LABELS, REPEATS, type Repeat } from "@/features/reminders/schemas";
import { saveEvent, type EventState } from "./actions";
import { CATEGORIES, CATEGORY_LABELS, REMIND, REMIND_LABELS, type Category } from "./schemas";

export type EventDefaults = {
  id?: string; space?: string; title?: string; description?: string; location?: string; category?: Category;
  date?: string; time?: string; timezone?: string; repeat?: Repeat; basis?: "explicit" | "inferred";
  sourceEntries?: string[]; sourcePages?: string[];
};

export function EventForm({ spaces, values = {} }: { spaces: { id: string; name: string }[]; values?: EventDefaults }) {
  const [state, action, pending] = useActionState<EventState, FormData>(saveEvent, {});
  const zone = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const editing = Boolean(values.id);

  useEffect(() => {
    if (zone.current && !values.timezone) zone.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  });
  useEffect(() => {
    if (state.saved) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="sheet flex flex-col gap-3">
      <h2>{editing ? "Edit event" : "New event"}</h2>
      <input type="hidden" name="id" value={values.id ?? ""} />
      <input type="hidden" name="basis" value={values.basis ?? "explicit"} />
      <input ref={zone} type="hidden" name="timezone" defaultValue={values.timezone ?? "Asia/Karachi"} />
      {values.sourceEntries?.map((entry) => <input key={entry} type="hidden" name="source_entries" value={entry} />)}
      {values.sourcePages?.map((page) => <input key={page} type="hidden" name="source_pages" value={page} />)}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">What is happening</span>
        <input className="input" name="title" required maxLength={200} defaultValue={values.title} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Kind of event</span>
        <select className="input" name="category" defaultValue={values.category ?? "other"}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Date</span>
          <input className="input" type="date" name="date" required defaultValue={values.date} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Time (leave empty for all day)</span>
          <input className="input" type="time" name="time" defaultValue={values.time} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Repeat</span>
        <select className="input" name="repeat" defaultValue={values.repeat ?? "none"}>
          {REPEATS.map((r) => <option key={r} value={r}>{REPEAT_LABELS[r]}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Where (optional)</span>
        <input className="input" name="location" maxLength={200} defaultValue={values.location} />
      </label>
      {editing || values.sourceEntries?.length || values.sourcePages?.length ? (
        <input type="hidden" name="space" value={values.space ?? ""} />
      ) : (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Who is it for</span>
          <select className="input" name="space" defaultValue={values.space ?? ""}>
            <option value="">Only me</option>
            {spaces.map((s) => <option key={s.id} value={s.id}>Everyone in {s.name}</option>)}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Notes (optional)</span>
        <textarea className="input" name="description" maxLength={2000} defaultValue={values.description} />
      </label>
      {!editing && (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Reminder</span>
          <select className="input" name="remind" defaultValue="none">
            {REMIND.map((r) => <option key={r} value={r}>{REMIND_LABELS[r]}</option>)}
          </select>
        </label>
      )}
      <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
      <p role="status" className="text-sm font-semibold text-plum empty:hidden">{state.saved ? `Event saved. ${state.note ?? ""}` : ""}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={pending}>{pending ? "Saving..." : editing ? "Save changes" : "Add event"}</button>
        {editing && <Link href="/events" className="link">Cancel</Link>}
      </div>
    </form>
  );
}
