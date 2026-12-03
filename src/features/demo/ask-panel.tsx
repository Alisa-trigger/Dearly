"use client";

import { useActionState } from "react";
import { askDemo, type DemoState } from "./actions";
import { DEMO_QUESTIONS, demoQuestion, type DemoAgent } from "./questions";

/** Suggested questions and the latest answer for one of the two companions. */
export function AskPanel({ agent, title, intro }: Readonly<{ agent: DemoAgent; title: string; intro: string }>) {
  const [state, action, pending] = useActionState<DemoState, FormData>(askDemo, {});
  const asked = demoQuestion(state.questionId);

  return (
    <section className="sheet" aria-labelledby={`ask-${agent}`}>
      <h2 id={`ask-${agent}`}>{title}</h2>
      <p className="mt-1 text-sm text-muted">{intro}</p>
      <form action={action} className="mt-4 grid gap-2">
        {DEMO_QUESTIONS.filter((question) => question.agent === agent).map((question) => (
          <button key={question.id} name="questionId" value={question.id} disabled={pending} className="btn-outline !block text-left">
            <span className="block text-xs font-bold uppercase tracking-wide text-rose-ink">{question.shows}</span>
            {question.text}
          </button>
        ))}
      </form>
      <div aria-live="polite" className="mt-4">
        {pending && <p className="text-muted">Turning the pages…</p>}
        {!pending && state.error && <p role="alert" className="demo-note">{state.error}</p>}
        {!pending && state.answer && asked && (
          <div className="demo-answer">
            <p className="text-sm font-bold">{asked.text}</p>
            <p className="mt-2 whitespace-pre-wrap">{state.answer.reply}</p>
            {state.answer.sources.length > 0 && (
              <>
                <p className="mt-3 text-sm font-bold">From these sample pages</p>
                <ul className="mt-1 flex flex-wrap gap-2 text-sm">
                  {state.answer.sources.map((source) => (
                    <li key={source.id}>
                      <a className="link" href={`#${source.id}`}>{source.date} · {source.title}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {state.answer.cards.length > 0 && (
              <p className="mt-3 text-sm">Understanding Cards used: {state.answer.cards.map((card) => `@${card.from}, “${card.prompt}”`).join("; ")}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
