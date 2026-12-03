"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { WritingHelp } from "@/features/companion/writing-help";
import { saveEntry, type EntryState } from "./actions";
import { MOODS } from "./schemas";

const STICKERS = ["🌸", "🌷", "🌼", "🍀", "💗", "💙", "🤍", "✨", "⭐", "🌙", "☁️", "🌈", "🎀", "🧸", "🐣", "🦋", "🍓", "🍰", "☕", "📷", "🎧", "✈️", "📌", "💌"];
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

export type EntryFormProps = {
  assistant: boolean;
  entry?: { id: string; title: string; body_text: string; entry_date: string; mood: string; tags: string };
};

export function EntryForm({ entry, assistant }: EntryFormProps) {
  const body = useRef<HTMLTextAreaElement>(null);
  const [state, formAction, pending] = useActionState<EntryState, FormData>(saveEntry, {});
  const values = state.values ?? entry;
  const dateInput = useRef<HTMLInputElement>(null);

  const [date, setDate] = useState(entry?.entry_date ?? "");
  const day = date ? (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7 : -1;

  // A new entry defaults to today in the writer's own time zone.
  useEffect(() => {
    const input = dateInput.current;
    if (!input) return;
    if (!input.value) input.value = new Date().toLocaleDateString("en-CA");
    setDate(input.value);
  }, []);

  // A sticker goes in where the cursor is, and is saved as part of the words.
  function stick(sticker: string) {
    const box = body.current;
    if (!box) return;
    box.setRangeText(sticker, box.selectionStart, box.selectionEnd, "end");
    box.focus();
  }

  return (
    <form action={formAction} className="journal">
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <div className="journal-head">
        <label>
          <span className="sr-only">Date</span>
          <input ref={dateInput} type="date" name="entry_date" required defaultValue={values?.entry_date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <ol aria-hidden="true">
          {WEEK.map((letter, i) => (
            <li key={i} className={i === day ? "on" : undefined}>{letter}</li>
          ))}
        </ol>
      </div>
      <label className="journal-title">
        <span className="sr-only">Title (optional)</span>
        <input name="title" maxLength={200} defaultValue={values?.title} placeholder="Title (optional)" />
      </label>
      <label>
        <span className="sr-only">Your entry</span>
        <textarea ref={body} className="journal-lines" name="body_text" required maxLength={50000} defaultValue={values?.body_text} placeholder="Today..." />
      </label>
      <fieldset className="stickers">
        <legend>Stickers</legend>
        {STICKERS.map((sticker) => (
          <button key={sticker} type="button" onClick={() => stick(sticker)} aria-label={`Add ${sticker} sticker`}>{sticker}</button>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Mood (optional)</span>
          <select key={values?.mood} className="input" name="mood" defaultValue={values?.mood ?? ""}>
            <option value="">Not set</option>
            {MOODS.map((mood) => (
              <option key={mood}>{mood}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Tags (optional, separated by commas)</span>
          <input className="input" name="tags" defaultValue={values?.tags} />
        </label>
      </div>
      <WritingHelp
        enabled={assistant}
        read={() => body.current?.value ?? ""}
        apply={(text) => body.current && (body.current.value = text)}
      />
      <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={pending}>{pending ? "Saving..." : "Save privately"}</button>
        <Link href={entry ? `/diary/${entry.id}` : "/diary"} className="link">Cancel</Link>
        <span className="tag">Private: only you can see this</span>
      </div>
    </form>
  );
}
