"use client";

import { useState, useTransition } from "react";
import { deleteReceivedLetter, openLetter, type OpenedLetter } from "./actions";
import { Paper } from "./paper";

/** A sealed envelope. The words are fetched only when the person opens it. */
export function OpenableLetter({ id, sender, subject, wasOpened }: { id: string; sender: string | null; subject: string; wasOpened: boolean }) {
  const [letter, setLetter] = useState<Extract<OpenedLetter, { subject: string }> | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const open = () =>
    start(async () => {
      const result = await openLetter(id);
      if ("error" in result) setError(result.error);
      else setLetter(result);
    });

  return (
    <div className="flex flex-col gap-4">
      <div className={`envelope ${letter ? "envelope-open" : ""}`} aria-label={letter ? "Open envelope" : "Sealed envelope"}>
        <div className="envelope-flap" aria-hidden="true" />
        <div className="envelope-front">
          <p className="tag">From</p>
          <p className="font-display text-2xl">{sender === null ? "A former member" : `@${sender}`}</p>
          {subject && <p className="text-sm text-muted">{subject}</p>}
        </div>
        {!letter && <span className="envelope-seal" aria-hidden="true" />}
      </div>
      {!letter && (
        <button className="btn self-start" onClick={open} disabled={pending}>
          {pending ? "Opening..." : wasOpened ? "Read it again" : "Open this letter"}
        </button>
      )}
      <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{error}</p>
      {letter && (
        <div className="letter-unfold">
          <Paper subject={letter.subject} body={letter.body} from={letter.from} sentAt={letter.sentAt} />
          <details className="mt-4">
            <summary className="link cursor-pointer list-none text-sm">Delete this letter</summary>
            <form action={deleteReceivedLetter} className="mt-2">
              <input type="hidden" name="id" value={id} />
              <p className="mb-2 text-sm">Delete your copy of this letter? The sender keeps their own record. This cannot be undone.</p>
              <button className="btn">Yes, delete it</button>
            </form>
          </details>
        </div>
      )}
    </div>
  );
}
