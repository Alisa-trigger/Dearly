"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { suggestCardQuestions } from "@/features/companion/actions";
import { saveCard, type CardState } from "./actions";
import { KIND_INFO, KINDS, type Kind } from "./schemas";

export type CardDefaults = { id?: string; kind?: Kind; prompt?: string; answer?: string; sharedWith?: string[] };

/** Writing a card. It is private; sharing is a separate, deliberate step on the card itself. */
export function CardForm({ values = {}, assistant }: { values?: CardDefaults; assistant: boolean }) {
  const [state, action, pending] = useActionState<CardState, FormData>(saveCard, {});
  const [kind, setKind] = useState<Kind>(values.kind ?? "communication");
  const [prompt, setPrompt] = useState(values.prompt ?? KIND_INFO[values.kind ?? "communication"].prompt);
  const [ideas, setIdeas] = useState<string[]>([]);
  const [ideaError, setIdeaError] = useState("");
  const [asking, setAsking] = useState(false);
  const editing = Boolean(values.id);

  function chooseKind(next: Kind) {
    setKind(next);
    setIdeas([]);
    // Offer the usual question, unless the person has already written their own.
    if (!editing || prompt === KIND_INFO[kind].prompt) setPrompt(KIND_INFO[next].prompt);
  }

  async function suggest() {
    setAsking(true);
    setIdeaError("");
    const result = await suggestCardQuestions(kind).catch(() => ({ error: "That did not work. Please try again.", questions: undefined }));
    setAsking(false);
    if (result.questions) setIdeas(result.questions);
    else setIdeaError(result.error ?? "");
  }

  return (
    <form action={action} className="sheet flex flex-col gap-3">
      <h2>{editing ? "Edit card" : "New card"}</h2>
      <input type="hidden" name="id" value={values.id ?? ""} />
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Kind of card</span>
        <select className="input" name="kind" value={kind} onChange={(e) => chooseKind(e.target.value as Kind)}>
          {KINDS.map((k) => <option key={k} value={k}>{KIND_INFO[k].label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">The question</span>
        <input className="input" name="prompt" value={prompt} maxLength={200} required onChange={(e) => setPrompt(e.target.value)} />
      </label>
      {assistant ? (
        <div className="flex flex-col gap-2">
          <button type="button" className="btn-outline self-start" onClick={() => void suggest()} disabled={asking}>
            {asking ? "Thinking..." : "Suggest a question"}
          </button>
          <p className="text-sm text-muted">Sends only the name of the kind of card to Google&apos;s Gemini, nothing you have written.</p>
          {ideas.map((idea) => (
            <button key={idea} type="button" className="btn-outline self-start text-left" onClick={() => setPrompt(idea)}>{idea}</button>
          ))}
          <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{ideaError}</p>
        </div>
      ) : (
        <p className="text-sm text-muted">Want help finding a question? <Link href="/companion" className="link">Turn your companion on</Link>.</p>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Your answer</span>
        <textarea className="input min-h-32" name="answer" defaultValue={values.answer} maxLength={2000} required />
      </label>
      {values.sharedWith && values.sharedWith.length > 0 ? (
        <p className="notice text-sm">This card is shared with {values.sharedWith.join(", ")}. They see your changes as soon as you save.</p>
      ) : (
        <p className="text-sm text-muted">Private. Only you can see it until you share it.</p>
      )}
      <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{state.error}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={pending}>{pending ? "Saving..." : editing ? "Save changes" : "Save card"}</button>
        {editing && <Link href="/understanding" className="link">Cancel</Link>}
      </div>
    </form>
  );
}
