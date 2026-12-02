import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { companionStatus } from "@/features/companion/server/consent";
import { formatEntryDate } from "@/features/diary/format";
import { listSpaces } from "@/features/people/data";
import { deleteCard, revokeShare, shareCard } from "@/features/understanding/actions";
import { CardForm } from "@/features/understanding/card-form";
import { listMyCards, listSharedWithMe } from "@/features/understanding/data";
import { cardMessage, KIND_INFO, OK_MESSAGES } from "@/features/understanding/schemas";

// Question suggestions call the model, which can take a while.
export const maxDuration = 300;

type Search = { tab?: string; edit?: string; ok?: string; problem?: string };

export default async function UnderstandingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { tab = "mine", edit, ok, problem } = await searchParams;
  const [mine, others, spaces, { enabled }] = await Promise.all([listMyCards(), listSharedWithMe(), listSpaces(), companionStatus()]);
  if (!mine.ready || !others.ready) {
    return (
      <div className="sheet">
        <h1>Understanding Cards are not set up yet</h1>
        <p className="mt-2 text-muted">The database update for Understanding Cards has not been applied.</p>
      </div>
    );
  }
  const editing = mine.cards.find((card) => card.id === edit);
  const current = tab === "shared" ? "shared" : "mine";

  return (
    <>
      {ok && OK_MESSAGES[ok] && <p role="status" className="notice mb-4">{OK_MESSAGES[ok]}</p>}
      {problem && <p role="alert" className="mb-4 font-semibold text-red-700">{cardMessage(problem)}</p>}
      <h1>Understanding Cards</h1>
      <p className="text-muted">Things you choose to tell the people close to you, in your own words. Private until you share a card, and you can stop at any time.</p>

      <nav aria-label="Cards" className="mt-5 flex flex-wrap gap-2">
        <Link href="/understanding" className={current === "mine" ? "btn" : "btn-outline"}>My cards ({mine.cards.length})</Link>
        <Link href="/understanding?tab=shared" className={current === "shared" ? "btn" : "btn-outline"}>Shared with me ({others.cards.length})</Link>
      </nav>

      {current === "shared" ? (
        <section className="mt-6" aria-label="Shared with me">
          {others.cards.length === 0 && <p className="text-muted">Nobody has shared a card with you yet.</p>}
          <ul className="grid gap-5 md:grid-cols-2">
            {others.cards.map((card) => (
              <li key={`${card.card_id}:${card.via_space ?? "you"}`} className="sheet">
                <p className="flex flex-wrap gap-1">
                  <span className="tag">@{card.owner_username}&apos;s card</span>
                  <span className="tag">{card.via_space ? `Shared with ${card.via_space}` : "Shared with you"}</span>
                </p>
                <h2 className="mt-2 text-xl">{card.prompt}</h2>
                <p className="mt-2 break-words whitespace-pre-wrap">{card.answer}</p>
                <p className="mt-3 text-sm text-muted">Written by @{card.owner_username}. Shared on {formatEntryDate(card.shared_at.slice(0, 10))}. These are their words, not a judgement.</p>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
          <section aria-label="My cards">
            {mine.cards.length === 0 && <p className="text-muted">No cards yet. Start with one: how you like to be reached, or what helps when you are upset.</p>}
            <ul className="grid gap-5">
              {mine.cards.map((card) => (
                <li key={card.id} className="sheet">
                  <p className="flex flex-wrap gap-1">
                    <span className="tag">{KIND_INFO[card.kind].label}</span>
                    {card.shares.length === 0 ? <span className="tag">Private</span> : <span className="tag">Shared with {card.shares.length}</span>}
                  </p>
                  <h2 className="mt-2 text-xl">{card.prompt}</h2>
                  <p className="mt-2 break-words whitespace-pre-wrap">{card.answer}</p>

                  {card.shares.length > 0 && (
                    <ul className="mt-3 border-t-2 border-edge pt-2">
                      {card.shares.map((share) => (
                        <li key={share.share_id} className="flex flex-wrap items-center justify-between gap-2 py-1 text-sm">
                          <span>{share.with_person ? `@${share.with_person}` : `Everyone in ${share.with_space}`}</span>
                          <form action={revokeShare}>
                            <input type="hidden" name="share" value={share.share_id} />
                            <SubmitButton className="btn-outline !px-3 !py-1">Stop sharing</SubmitButton>
                          </form>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-3 flex flex-wrap items-start gap-3">
                    <Link href={`/understanding?edit=${card.id}`} className="link text-sm">Edit</Link>
                    <details>
                      <summary className="link cursor-pointer list-none text-sm">Share</summary>
                      <div className="mt-2 flex flex-col gap-3">
                        <form action={shareCard} className="flex flex-wrap items-end gap-2">
                          <input type="hidden" name="id" value={card.id} />
                          <label className="flex flex-col gap-1">
                            <span className="text-sm font-semibold">With one person (username)</span>
                            <input className="input" name="username" autoCapitalize="none" autoComplete="off" required />
                          </label>
                          <SubmitButton className="btn-outline">Share with them</SubmitButton>
                        </form>
                        {spaces.length > 0 && (
                          <form action={shareCard} className="flex flex-wrap items-end gap-2">
                            <input type="hidden" name="id" value={card.id} />
                            <label className="flex flex-col gap-1">
                              <span className="text-sm font-semibold">Or with a whole space</span>
                              <select className="input" name="space" required>
                                {spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}
                              </select>
                            </label>
                            <SubmitButton className="btn-outline">Share with the space</SubmitButton>
                          </form>
                        )}
                        <p className="text-sm text-muted">Only the people you pick can see it, and the shared companion of a space can use it to answer questions about you.</p>
                      </div>
                    </details>
                    <details>
                      <summary className="link cursor-pointer list-none text-sm">Delete</summary>
                      <form action={deleteCard} className="mt-2">
                        <input type="hidden" name="id" value={card.id} />
                        <p className="mb-2 text-sm">Delete this card{card.shares.length > 0 ? ` and stop sharing it with ${card.shares.length === 1 ? "1 recipient" : `${card.shares.length} recipients`}` : ""}? This cannot be undone.</p>
                        <button className="btn">Yes, delete it</button>
                      </form>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <div>
            <CardForm
              key={editing?.id ?? "new"}
              assistant={enabled}
              values={editing ? { id: editing.id, kind: editing.kind, prompt: editing.prompt, answer: editing.answer, sharedWith: editing.shares.map((s) => (s.with_person ? `@${s.with_person}` : (s.with_space ?? "a space"))) } : {}}
            />
          </div>
        </div>
      )}
    </>
  );
}
