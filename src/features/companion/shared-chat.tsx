"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { SaveEventSuggestion } from "@/features/events/suggestion";
import { SaveSuggestion } from "@/features/reminders/suggestion";
import { askShared, type SharedState } from "./actions";

export function SharedChat({ spaceId, enabled }: { spaceId: string; enabled: boolean }) {
  const [state, action, pending] = useActionState<SharedState, FormData>(askShared, {});
  const today = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (today.current) today.current.value = new Date().toLocaleDateString("en-CA");
  });

  return (
    <section className="sheet mt-8" aria-label="Shared memory companion">
      <h2>Ask about your shared memories</h2>
      <p className="mt-1 text-sm text-muted">
        An AI, not a person. It reads only pages their authors added to memories, never anyone&apos;s private diary.
      </p>
      {!enabled ? (
        <p className="mt-3">
          <Link href="/companion" className="link">Turn your companion on</Link> to ask questions here.
        </p>
      ) : (
        <>
          {state.reply && (
            <div className="mt-4" aria-live="polite">
              <p className="tag">You asked</p>
              <p className="break-words">{state.question}</p>
              <p className="tag mt-3">Companion</p>
              <p className="break-words whitespace-pre-wrap">{state.reply}</p>
              {state.proposals?.map((p, i) =>
                // Every source page travels with it, so history and consent rules apply to what is saved.
                p.kind === "event" ? (
                  <SaveEventSuggestion
                    key={`${state.question}:${i}`}
                    spaceId={spaceId}
                    suggestion={{ title: p.title, date: p.date, time: p.time ?? undefined, category: p.category, repeat: p.repeat, basis: p.basis, sourcePages: p.sourceIds }}
                  />
                ) : (
                  <SaveSuggestion key={`${state.question}:${i}`} spaceId={spaceId} suggestion={{ title: p.title, date: p.date, time: p.time, repeat: p.repeat, sourcePages: p.sourceIds }} />
                ),
              )}
              {state.cards?.map((card) => (
                <p key={card.id} className="mt-2 text-sm">
                  <span className="tag">Understanding Card</span>{" "}
                  <Link href="/understanding?tab=shared" className="link">{card.from === "you" ? "Your card" : `${card.from}'s card`}: {card.prompt}</Link>
                </p>
              ))}
              {state.sources && state.sources.length > 0 && (
                <ul className="mt-2 border-l-2 border-line pl-3">
                  {state.sources.map((source) => (
                    <li key={source.id} className="mt-1">
                      <Link href={`/our-diary/${spaceId}?spread=${source.spreadId}`} className="link">
                        {source.title}, {source.date}
                      </Link>
                      <span className="line-clamp-2 text-sm text-muted">“{source.excerpt}”</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <form action={action} className="mt-4 flex flex-col gap-3">
            <input type="hidden" name="spaceId" value={spaceId} />
            <input ref={today} type="hidden" name="today" />
            <label>
              <span className="text-sm font-semibold">Your question</span>
              <textarea className="input min-h-20" name="question" required maxLength={1000} />
            </label>
            <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
            <button className="btn self-start" disabled={pending}>{pending ? "Looking..." : "Ask about us"}</button>
          </form>
        </>
      )}
    </section>
  );
}
