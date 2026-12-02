"use client";

import Link from "next/link";
import { useState } from "react";
import { helpWithWriting } from "./actions";
import type { WritingSuggestion, WritingTask } from "./core/writing";

/** A suggestion is shown beside the writing and changes it only when the writer says so. */
const LABELS: Record<WritingTask, string> = { polish: "Improve wording", questions: "Ask me questions", draft: "Draft from my notes" };

export function WritingHelp({ enabled, read, apply, tasks = ["polish", "questions"] }: { enabled: boolean; read: () => string; apply?: (text: string) => void; tasks?: WritingTask[] }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ sent: string; suggestion: WritingSuggestion } | null>(null);

  if (!enabled) {
    return (
      <p className="text-sm text-muted">
        Want help with your writing? <Link href="/companion" className="link">Turn your companion on</Link>.
      </p>
    );
  }

  async function ask(task: WritingTask) {
    const sent = read();
    setPending(true);
    setError("");
    setResult(null);
    const response = await helpWithWriting(task, sent).catch(() => ({ error: "That did not work. Please try again.", suggestion: undefined }));
    setPending(false);
    if (response.suggestion) setResult({ sent, suggestion: response.suggestion });
    else setError(response.error ?? "");
  }

  function use(text: string, sent: string) {
    // Never replace words written after the suggestion was requested.
    if (read() !== sent) return setError("You have written more since asking. Ask again so nothing is lost.");
    apply?.(text);
    setResult(null);
  }

  return (
    <section aria-label="Writing help" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {tasks.map((task) => (
          <button key={task} type="button" className="btn-outline" disabled={pending} onClick={() => void ask(task)}>{LABELS[task]}</button>
        ))}
        <span className="text-sm text-muted">Sends what is written here to Google&apos;s Gemini.</span>
      </div>
      {pending && <p role="status" className="animate-pulse text-muted">Reading your words...</p>}
      <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
      {result && (
        <div role="status" className="sheet">
          <p className="tag">Suggestion from your companion (AI)</p>
          {result.suggestion.task !== "questions" ? (
            <p className="mt-2 break-words whitespace-pre-wrap">{result.suggestion.text}</p>
          ) : (
            <ul className="mt-2 list-disc pl-5">
              {result.suggestion.questions.map((question) => <li key={question}>{question}</li>)}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {apply && result.suggestion.task !== "questions" && (
              <button type="button" className="btn" onClick={() => result.suggestion.task !== "questions" && use(result.suggestion.text, result.sent)}>
                {result.suggestion.task === "draft" ? "Use this draft" : "Use this wording"}
              </button>
            )}
            <button type="button" className="btn-outline" onClick={() => setResult(null)}>Dismiss</button>
          </div>
        </div>
      )}
    </section>
  );
}
