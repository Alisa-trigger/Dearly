"use client";

import { useActionState } from "react";
import { SaveEventSuggestion } from "@/features/events/suggestion";
import { categoryLabel } from "@/features/events/format";
import { findEntryDates, type DatesState } from "./actions";

export function FindDatesPanel({ entryId }: { entryId: string }) {
  const [state, action, pending] = useActionState<DatesState, FormData>(findEntryDates, {});

  return (
    <section className="sheet mt-4">
      <h2>Dates in this entry</h2>
      <form action={action} className="mt-2">
        <input type="hidden" name="id" value={entryId} />
        <button className="btn-outline" disabled={pending}>{pending ? "Looking..." : "Find dates"}</button>
      </form>
      <p role="alert" className="mt-2 text-sm text-red-700 empty:hidden">{state.error}</p>
      {state.suggestions && (
        <div role="status" className="mt-3">
          {state.suggestions.length === 0 ? (
            <p className="text-muted">No dates or events found.</p>
          ) : (
            <>
              <ul>
                {state.suggestions.map((s, index) => (
                  <li key={index} className="border-b border-line py-3">
                    <p>
                      <strong>{s.label}</strong> <span className="tag">{categoryLabel(s.category)}</span>
                    </p>
                    <p className="text-sm text-muted">The entry says: “{s.quote}”</p>
                    <SaveEventSuggestion
                      suggestion={{
                        title: s.label, date: s.date, category: s.category, basis: s.basis, sourceEntries: [entryId],
                        repeat: s.category === "birthday" || s.category === "anniversary" ? "yearly" : "none",
                      }}
                    />
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-muted">
                Suggestions only. Nothing is saved unless you press Save event. A date marked “worked out” was calculated from words like “next Friday”, so check it.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
