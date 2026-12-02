"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { SaveEventSuggestion } from "@/features/events/suggestion";
import { SaveSuggestion } from "@/features/reminders/suggestion";
import { askCompanion, type ChatState } from "./actions";

const IDEAS = ["When did we last go somewhere new?", "What have I been thinking about lately?", "Help me write about today."];

export function CompanionChat() {
  const [state, action, pending] = useActionState<ChatState, FormData>(askCompanion, { messages: [] });
  const today = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (today.current) today.current.value = new Date().toLocaleDateString("en-CA");
  });

  return (
    <div className="sheet">
      <div aria-live="polite" className="flex flex-col gap-5">
        {state.messages.length === 0 && (
          <div className="text-muted">
            <p>Ask about something you wrote, or for help with your writing.</p>
            <p className="mt-2 flex flex-wrap gap-2">
              {IDEAS.map((idea) => (
                <button key={idea} type="button" className="btn-outline" onClick={() => box.current && (box.current.value = idea)}>
                  {idea}
                </button>
              ))}
            </p>
          </div>
        )}
        {state.messages.map((message, index) => (
          <div key={index}>
            <p className="tag">{message.role === "user" ? "You asked" : "Your companion"}</p>
            <p className="mt-1 break-words whitespace-pre-wrap">{message.text}</p>
            {message.proposals?.map((p, i) =>
              p.kind === "event" ? (
                <SaveEventSuggestion
                  key={i}
                  suggestion={{ title: p.title, date: p.date, time: p.time ?? undefined, category: p.category, repeat: p.repeat, basis: p.basis, sourceEntries: p.sourceIds }}
                />
              ) : (
                // A personal reminder links one entry; the first source is kept.
                <SaveSuggestion key={i} suggestion={{ title: p.title, date: p.date, time: p.time, repeat: p.repeat, sourceEntry: p.sourceIds[0] }} />
              ),
            )}
            {message.cards?.map((card) => (
              <p key={card.id} className="mt-2 text-sm">
                <span className="tag">Understanding Card</span>{" "}
                <Link href={card.from === "you" ? "/understanding" : "/understanding?tab=shared"} className="link">
                  {card.from === "you" ? "Your card" : `${card.from}'s card`}: {card.prompt}
                </Link>
              </p>
            ))}
            {message.sources && message.sources.length > 0 && (
              <ul className="mt-2 border-l-2 border-line pl-3">
                {message.sources.map((source) => (
                  <li key={source.id} className="mt-1">
                    <Link href={`/diary/${source.id}`} className="link">
                      From your diary: {source.title}, {source.date}
                    </Link>
                    <span className="line-clamp-2 text-sm text-muted">“{source.excerpt}”</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {pending && <p role="status" className="animate-pulse text-muted">Looking through your diary...</p>}
      </div>
      <form action={action} className="mt-6 flex flex-col gap-3">
        <input ref={today} type="hidden" name="today" />
        <label>
          <span className="text-sm font-semibold">Your question</span>
          <textarea ref={box} className="input min-h-24" name="question" required maxLength={1000} />
        </label>
        <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
        <button className="btn self-start" disabled={pending}>{pending ? "Thinking..." : "Ask"}</button>
      </form>
    </div>
  );
}
