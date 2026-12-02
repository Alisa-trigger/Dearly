"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveReminder, type ReminderState } from "./actions";
import { REPEAT_LABELS, type Repeat } from "./schemas";

export type ReminderSuggestion = { title: string; date: string; time: string; repeat: Repeat; sourceEntry?: string; sourcePages?: string[] };

/** A date the companion noticed. Nothing is saved until the person presses the button. */
export function SaveSuggestion({ suggestion, spaceId }: { suggestion: ReminderSuggestion; spaceId?: string }) {
  const [state, action, pending] = useActionState<ReminderState, FormData>(saveReminder, {});
  const zone = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (zone.current) zone.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  });

  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-3">
      <input type="hidden" name="title" value={suggestion.title} />
      <input type="hidden" name="date" value={suggestion.date} />
      <input type="hidden" name="time" value={suggestion.time} />
      <input type="hidden" name="repeat" value={suggestion.repeat} />
      <input type="hidden" name="space" value={spaceId ?? ""} />
      <input type="hidden" name="source_entry" value={spaceId ? "" : (suggestion.sourceEntry ?? "")} />
      {spaceId && suggestion.sourcePages?.map((page) => <input key={page} type="hidden" name="source_pages" value={page} />)}
      <input ref={zone} type="hidden" name="timezone" defaultValue="Asia/Karachi" />
      <span className="text-sm">
        <strong>{suggestion.title}</strong> · {suggestion.date} at {suggestion.time} · {REPEAT_LABELS[suggestion.repeat]}
      </span>
      {state.saved ? (
        <span role="status" className="tag">Saved to reminders</span>
      ) : (
        <button className="btn-outline" disabled={pending}>{spaceId ? "Save for this space" : "Save reminder"}</button>
      )}
      <span role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</span>
    </form>
  );
}
