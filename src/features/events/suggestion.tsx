"use client";

import { useActionState, useEffect, useRef } from "react";
import { REPEAT_LABELS, type Repeat } from "@/features/reminders/schemas";
import { saveEvent, type EventState } from "./actions";
import { CATEGORY_LABELS, REMIND, REMIND_LABELS, type Category } from "./schemas";

export type EventSuggestion = {
  title: string;
  /** Null when the words do not fix a day: the person must choose one. */
  date: string | null;
  time?: string;
  category: Category;
  repeat: Repeat;
  basis: "explicit" | "inferred";
  sourceEntries?: string[];
  sourcePages?: string[];
};

/** An event the companion noticed. Nothing is saved until the person presses the button. */
export function SaveEventSuggestion({ suggestion, spaceId }: { suggestion: EventSuggestion; spaceId?: string }) {
  const [state, action, pending] = useActionState<EventState, FormData>(saveEvent, {});
  const zone = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (zone.current) zone.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  });

  return (
    <form action={action} className="mt-2 flex flex-col gap-2 border-2 border-edge bg-paper p-3">
      <input type="hidden" name="title" value={suggestion.title} />
      <input type="hidden" name="category" value={suggestion.category} />
      <input type="hidden" name="repeat" value={suggestion.repeat} />
      <input type="hidden" name="time" value={suggestion.time ?? ""} />
      <input type="hidden" name="space" value={spaceId ?? ""} />
      <input type="hidden" name="basis" value={suggestion.basis} />
      <input ref={zone} type="hidden" name="timezone" defaultValue="Asia/Karachi" />
      {suggestion.sourceEntries?.map((entry) => <input key={entry} type="hidden" name="source_entries" value={entry} />)}
      {suggestion.sourcePages?.map((page) => <input key={page} type="hidden" name="source_pages" value={page} />)}
      <p className="text-sm">
        <strong>{suggestion.title}</strong> · {CATEGORY_LABELS[suggestion.category]} · {REPEAT_LABELS[suggestion.repeat]}
        <span className="tag ml-2">{suggestion.date === null ? "Date not clear" : suggestion.basis === "explicit" ? "Date stated" : "Date worked out"}</span>
      </p>
      {suggestion.date === null || suggestion.basis === "inferred" ? (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">{suggestion.date === null ? "Choose the date:" : "Check the date:"}</span>
          <input className="input !w-auto" type="date" name="date" required defaultValue={suggestion.date ?? ""} />
        </label>
      ) : (
        <input type="hidden" name="date" value={suggestion.date} />
      )}
      <label className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">Reminder:</span>
        <select className="input !w-auto" name="remind" defaultValue="none">
          {REMIND.map((r) => <option key={r} value={r}>{REMIND_LABELS[r]}</option>)}
        </select>
      </label>
      {state.saved ? (
        <p role="status" className="tag self-start">Saved to events. {state.note}</p>
      ) : (
        <button className="btn self-start" disabled={pending}>{spaceId ? "Save event for this space" : "Save event"}</button>
      )}
      <span role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</span>
    </form>
  );
}
