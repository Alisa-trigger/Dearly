import { formatEntryDate } from "@/features/diary/format";

/** A letter on paper. Line breaks are kept exactly as written. */
export function Paper({ subject, body, from, to, sentAt }: { subject: string; body: string; from?: string | null; to?: string | null; sentAt?: string | null }) {
  return (
    <article className="letter-paper" aria-label="Letter">
      {sentAt && <p className="text-sm text-muted">{formatEntryDate(sentAt.slice(0, 10))}</p>}
      {to && <p className="tag">To @{to}</p>}
      {subject && <h2 className="mt-2 break-words">{subject}</h2>}
      <p className="ruled mt-4 font-display text-xl break-words whitespace-pre-wrap">{body || <span className="text-muted italic">Nothing written yet.</span>}</p>
      {from !== undefined && (
        <p className="mt-6 text-right font-display text-xl italic">{from === null ? "A former member" : from === "you" ? "You" : `@${from}`}</p>
      )}
    </article>
  );
}
