import Link from "next/link";
import { formatEntryDate } from "@/features/diary/format";
import { listMyLetters, listReceived } from "@/features/letters/data";
import { letterMessage, OK_MESSAGES } from "@/features/letters/schemas";

type Search = { tab?: string; ok?: string; problem?: string };
const TABS = [["inbox", "Received"], ["sent", "Sent"], ["drafts", "Drafts and unsent"]] as const;

export default async function LettersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { tab = "inbox", ok, problem } = await searchParams;
  const [received, mine] = await Promise.all([listReceived(), listMyLetters()]);
  if (!received.ready || !mine.ready) {
    return (
      <div className="sheet">
        <h1>Letters are not set up yet</h1>
        <p className="mt-2 text-muted">The database update for letters has not been applied.</p>
      </div>
    );
  }
  const sent = mine.items.filter((l) => l.status === "sent");
  const drafts = mine.items.filter((l) => l.status === "draft");
  const unopened = received.items.filter((l) => !l.opened_at).length;
  const counts = { inbox: received.items.length, sent: sent.length, drafts: drafts.length };
  const current = TABS.some(([key]) => key === tab) ? tab : "inbox";

  return (
    <>
      {ok && OK_MESSAGES[ok] && <p role="status" className="notice mb-4">{OK_MESSAGES[ok]}</p>}
      {problem && <p role="alert" className="mb-4 font-semibold text-red-700">{letterMessage(problem)}</p>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Letters</h1>
          <p className="text-muted">Written to one person, kept by them. Once sent, a letter cannot be changed or taken back.</p>
        </div>
        <Link href="/letters/new" className="btn">Write a letter</Link>
      </div>

      <nav aria-label="Letters" className="mt-5 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <Link key={key} href={`/letters?tab=${key}`} className={current === key ? "btn" : "btn-outline"} aria-current={current === key ? "page" : undefined}>
            {label} ({counts[key]}){key === "inbox" && unopened > 0 ? ` · ${unopened} unopened` : ""}
          </Link>
        ))}
      </nav>

      <section className="mt-6" aria-label={current}>
        {current === "inbox" && (
          <>
            {received.items.length === 0 && <p className="text-muted">No letters yet. When someone writes to you, an envelope appears here.</p>}
            <ul className="grid gap-5 sm:grid-cols-2">
              {received.items.map((letter) => (
                <li key={letter.id}>
                  <Link href={`/letters/received/${letter.id}`} className={`envelope block no-underline ${letter.opened_at ? "envelope-open" : ""}`}>
                    <span className="envelope-flap" aria-hidden="true" />
                    <span className="envelope-front block">
                      <span className="tag">{letter.opened_at ? "Opened" : "New"}</span>
                      <span className="mt-1 block font-display text-2xl">{letter.sender_username === null ? "A former member" : `@${letter.sender_username}`}</span>
                      <span className="block text-sm text-muted">{letter.subject || "No subject"} · {formatEntryDate(letter.sent_at.slice(0, 10))}</span>
                    </span>
                    {!letter.opened_at && <span className="envelope-seal" aria-hidden="true" />}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {current === "sent" && (
          <>
            {sent.length === 0 && <p className="text-muted">You have not sent a letter yet.</p>}
            {sent.map((l) => (
              <div key={l.id} className="rule-row">
                <Link href={`/letters/${l.id}`} className="link break-words">{l.subject || "No subject"}</Link>
                <span className="flex flex-wrap gap-1">
                  <span className="tag">To @{l.recipient_username ?? "someone"}</span>
                  <span className="tag">{l.sent_at ? formatEntryDate(l.sent_at.slice(0, 10)) : ""}</span>
                </span>
              </div>
            ))}
          </>
        )}
        {current === "drafts" && (
          <>
            {drafts.length === 0 && <p className="text-muted">No drafts. A letter you do not send stays here, private to you.</p>}
            {drafts.map((l) => (
              <div key={l.id} className="rule-row">
                <Link href={`/letters/${l.id}`} className="link break-words">{l.subject || "No subject"}</Link>
                <span className="flex flex-wrap gap-1">
                  <span className="tag">{l.recipient_id ? "Draft" : "Unsent"}</span>
                  <span className="tag">Edited {formatEntryDate(l.updated_at.slice(0, 10))}</span>
                </span>
              </div>
            ))}
          </>
        )}
      </section>
    </>
  );
}
