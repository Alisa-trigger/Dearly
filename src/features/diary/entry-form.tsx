"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { WritingHelp } from "@/features/companion/writing-help";
import { saveEntry, type EntryState } from "./actions";
import { MOODS } from "./schemas";

export type EntryFormProps = {
  assistant: boolean;
  entry?: { id: string; title: string; body_text: string; entry_date: string; mood: string; tags: string };
};

export function EntryForm({ entry, assistant }: EntryFormProps) {
  const body = useRef<HTMLTextAreaElement>(null);
  const [state, formAction, pending] = useActionState<EntryState, FormData>(saveEntry, {});
  const values = state.values ?? entry;
  const dateInput = useRef<HTMLInputElement>(null);

  // A new entry defaults to today in the writer's own time zone.
  useEffect(() => {
    const input = dateInput.current;
    if (input && !input.value) input.value = new Date().toLocaleDateString("en-CA");
  }, []);

  return (
    <form action={formAction} className="sheet mt-4 flex flex-col gap-4">
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Title (optional)</span>
        <input className="input" name="title" maxLength={200} defaultValue={values?.title} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Date</span>
          <input ref={dateInput} className="input" type="date" name="entry_date" required defaultValue={values?.entry_date} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Mood (optional)</span>
          <select key={values?.mood} className="input" name="mood" defaultValue={values?.mood ?? ""}>
            <option value="">Not set</option>
            {MOODS.map((mood) => (
              <option key={mood}>{mood}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Your entry</span>
        <textarea ref={body} className="input min-h-64" name="body_text" required maxLength={50000} defaultValue={values?.body_text} />
      </label>
      <WritingHelp
        enabled={assistant}
        read={() => body.current?.value ?? ""}
        apply={(text) => body.current && (body.current.value = text)}
      />
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Tags (optional, separated by commas)</span>
        <input className="input" name="tags" defaultValue={values?.tags} />
      </label>
      <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={pending}>{pending ? "Saving..." : "Save privately"}</button>
        <Link href={entry ? `/diary/${entry.id}` : "/diary"} className="link">Cancel</Link>
        <span className="tag">Private: only you can see this</span>
      </div>
    </form>
  );
}
