"use client";

import Link from "next/link";
import { useState } from "react";
import { WritingHelp } from "@/features/companion/writing-help";
import { formatEntryDate } from "@/features/diary/format";
import { useBook, type PageView, type SaveState } from "./use-book";

const SAVE_LABEL: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving...",
  offline: "Offline. Kept in this browser until it reconnects",
  paused: "Paused. Your draft is saved and only you can see it",
  readonly: "This page cannot be changed",
  slow: "Saving too fast. It will try again as you write",
};

function Page({ page, saveState, onType }: { page: PageView; saveState: SaveState; onType: (text: string) => void }) {
  const status = page.removed
    ? ""
    : page.mine
      ? SAVE_LABEL[saveState]
      : page.paused
        ? `${page.name} paused live writing`
        : page.typing
          ? "Writing now..."
          : page.online
            ? "Here now"
            : "";

  return (
    <article className="flex min-h-[420px] flex-col px-6 py-6" data-testid={page.mine ? "my-page" : "their-page"}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="tag">{page.mine ? "Your page" : `${page.name}'s page`}</span>
        <span role="status" className="text-xs text-muted" data-testid="status">{status}</span>
      </div>
      <h3 className="mt-1">
        {page.name} <span className="text-sm text-muted">@{page.username}</span>
        {page.edited && <span className="ml-2 text-sm text-muted italic">edited</span>}
      </h3>
      {page.removed ? (
        <p className="mt-6 text-muted italic">This contribution was removed.</p>
      ) : page.mine ? (
        <textarea
          aria-label="Your page"
          className="ruled mt-3 min-h-[320px] flex-1 resize-none bg-transparent font-display text-xl outline-none focus-visible:outline-1"
          value={page.text}
          maxLength={20000}
          disabled={!page.pageId || saveState === "readonly"}
          placeholder="Write here..."
          onChange={(event) => onType(event.target.value)}
        />
      ) : (
        <p className="ruled mt-3 flex-1 font-display text-xl break-words whitespace-pre-wrap" aria-live="off">
          {page.text || <span className="text-muted italic">Nothing written yet.</span>}
        </p>
      )}
    </article>
  );
}

export function OpenBook(props: { spaceId: string; spaceName: string; userId: string; me: string; initialSpread: string | null; assistant: boolean }) {
  const book = useBook(props);
  const [phonePage, setPhonePage] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  if (book.access === "loading") return <p role="status" className="sheet animate-pulse text-muted">Opening the book...</p>;
  if (book.access === "none") {
    return (
      <div className="sheet">
        <h1>You no longer have access to this book</h1>
        <p className="mt-3"><Link href="/dashboard" className="link">Back home</Link></p>
      </div>
    );
  }

  const index = book.spreads.findIndex((s) => s.id === book.spreadId);
  const spread = book.spreads[index];
  const mine = book.pages.find((p) => p.mine);
  const visible = phonePage ?? mine?.username;
  const nameOf = (pageId: string) => book.pages.find((p) => p.pageId === pageId)?.name ?? "Someone";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="break-words">{props.spaceName}</h1>
          {spread && (
            <p className="flex flex-wrap items-center gap-2 text-muted">
              <button className="link cursor-pointer disabled:opacity-30" disabled={index <= 0} onClick={() => book.setSpreadId(book.spreads[index - 1].id)} aria-label="Earlier pages">‹</button>
              <strong>{formatEntryDate(spread.spread_date)}</strong>
              <button className="link cursor-pointer disabled:opacity-30" disabled={index >= book.spreads.length - 1} onClick={() => book.setSpreadId(book.spreads[index + 1].id)} aria-label="Later pages">›</button>
              <span className="text-sm">Spread {index + 1} of {book.spreads.length}</span>
            </p>
          )}
        </div>
        {book.access === "ok" && (
          <div className="flex flex-wrap gap-2">
            {mine?.pageId && !mine.removed && (
              mine.paused
                ? <button className="btn" onClick={() => void book.resume()}>Resume</button>
                : <button className="btn-outline" onClick={() => void book.pause()}>Pause live</button>
            )}
            <button className="btn-outline" onClick={() => void book.newSpread()}>New spread</button>
          </div>
        )}
      </div>

      {book.access === "closed" && <p className="notice mt-3">This space has no owner and is read-only. Nothing has been deleted.</p>}
      {book.message && <p role="alert" className="mt-3 text-red-700">{book.message}</p>}

      {!spread ? (
        <div className="sheet mt-6 text-center">
          <p className="font-display text-2xl text-plum">The first page is waiting.</p>
          {book.access === "ok" && <button className="btn mt-4" onClick={() => void book.newSpread()}>Start today&apos;s page</button>}
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">
            While this book is open, others see your words as you write, unless you pause. Everyone with access to a page
            can see its history, including sentences that were later removed.
          </p>
          <div className="mt-3 grid grid-cols-2 border border-line bg-paper text-sm md:hidden">
            {book.pages.map((page) => (
              <button
                key={page.username}
                className={`cursor-pointer p-2 ${visible === page.username ? "border-b-2 border-rose font-semibold" : "text-muted"}`}
                onClick={() => setPhonePage(page.username)}
              >
                {page.mine ? "Your page" : page.name}
                {page.typing && " · writing"}
              </button>
            ))}
          </div>
          <div className="mt-3 grid rounded border border-line bg-paper shadow-[0_2px_0_#eadccb,0_5px_0_#f3e9db,0_8px_0_#e6d8c6,0_30px_40px_-24px_#4a2a4299] md:grid-cols-2">
            {book.pages.map((page, position) => (
              <div
                key={page.username}
                className={`${visible === page.username ? "" : "max-md:hidden"} ${position % 2 === 0 ? "border-line shadow-[inset_-34px_0_34px_-30px_#4a2a4233] md:border-r" : "shadow-[inset_34px_0_34px_-30px_#4a2a4233]"}`}
              >
                <Page page={page} saveState={book.saveState} onType={book.type} />
              </div>
            ))}
            {book.pages.length === 1 && (
              <div className="hidden items-center justify-center px-6 text-center text-muted md:flex">
                <p>Invite someone and their page appears here. <Link href="/people" className="link">People</Link></p>
              </div>
            )}
          </div>

          {mine?.pageId && !mine.removed && book.access === "ok" && (
            <div className="mt-6">
              {/* Reads only the writer's own words, and never writes on a shared page. */}
              <WritingHelp enabled={props.assistant} read={() => mine.text} />
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {mine?.pageId && !mine.removed && book.access === "ok" && (
              <>
                {book.consent === "active" ? (
                  <>
                    <span className="tag">Your page is in shared memories</span>
                    <button className="btn-outline" onClick={() => void book.remember(false)}>Remove from memories</button>
                  </>
                ) : (
                  <button className="btn" onClick={() => void book.remember(true)}>
                    {book.consent === "needs_update" ? "Update memory permission" : "Add to memories"}
                  </button>
                )}
                <span className="text-sm text-muted">
                  {book.consent === "needs_update"
                    ? "You changed this page, so it is not in memories until you update it."
                    : "Lets the shared companion answer from your page."}
                </span>
              </>
            )}
            <button className="link ml-auto cursor-pointer" onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory}>
              {showHistory ? "Hide history" : "Page history"}
            </button>
          </div>
          {showHistory && (
            <section className="sheet mt-3">
              <h2>Earlier versions</h2>
              {book.revisions.length === 0 && (
                <p className="text-muted">None yet. An earlier version is kept when someone comes back to a page after a break.</p>
              )}
              {book.revisions.map((revision) => (
                <div key={revision.id} className="border-b border-line py-3">
                  <p className="tag">{nameOf(revision.page_id)} · {new Date(revision.written_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                  <p className="mt-1 font-display text-lg break-words whitespace-pre-wrap">{revision.body_text}</p>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </>
  );
}
