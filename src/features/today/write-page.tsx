"use client";

import { useActionState, useState } from "react";
import { saveEntry, type EntryState } from "@/features/diary/actions";
import { PROMPTS } from "./days";

/** The right-hand page: a prompt card and lined paper that saves a private diary entry. */
export function WritePage({ today, first }: Readonly<{ today: string; first: number }>) {
  const [state, action, pending] = useActionState<EntryState, FormData>(saveEntry, {});
  const [index, setIndex] = useState(first);
  const [copied, setCopied] = useState(false);
  const prompt = PROMPTS[index];

  return (
    <>
      <div className="today-card">
        <p className="today-muted">A little prompt for today</p>
        <p className="today-prompt">{prompt}</p>
        <div className="flex justify-center gap-5 text-sm">
          <button type="button" className="today-quiet" onClick={() => void navigator.clipboard?.writeText(prompt).then(() => setCopied(true))}>
            {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="today-quiet" onClick={() => { setIndex((index + 1) % PROMPTS.length); setCopied(false); }}>
            Another prompt
          </button>
        </div>
      </div>
      <form action={action} className="flex flex-1 flex-col gap-3">
        <input type="hidden" name="entry_date" value={today} />
        <input type="hidden" name="title" value="" />
        <input type="hidden" name="mood" value="" />
        <input type="hidden" name="tags" value="" />
        <textarea
          name="body_text" required maxLength={50000} aria-label="Write today's page" defaultValue={state.values?.body_text}
          className="today-lines" placeholder="Use the prompt, or write anything you would like to keep…"
        />
        <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="today-muted">Only you can see this</span>
          <button className="today-save" disabled={pending}>{pending ? "Keeping…" : "Keep this page"}</button>
        </div>
      </form>
    </>
  );
}
