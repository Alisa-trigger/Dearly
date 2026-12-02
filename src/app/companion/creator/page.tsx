import Link from "next/link";
import { resetCompanion } from "@/features/creature/actions";
import { CompanionCreator } from "@/features/creature/creator";
import { getCompanion } from "@/features/creature/data";

export default async function CreatorPage({ searchParams }: { searchParams: Promise<{ saved?: string; reset?: string }> }) {
  const [{ saved, reset }, { ready, companion, entries }] = await Promise.all([searchParams, getCompanion()]);
  if (!ready) {
    return (
      <div className="sheet">
        <h1>Companions are not set up yet</h1>
        <p className="mt-2 text-muted">The database update for companions has not been applied.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-4xl">
      <p><Link href="/companion" className="link">Companion</Link></p>
      <h1 className="mt-2">{companion ? `${companion.name}'s look and personality` : "Make your companion"}</h1>
      <p className="mt-1 mb-4 text-muted">
        Your companion lives in the corner of Dearly. It is only a friend to look at: it cannot read anything. Your diary assistant stays separate, and nothing you choose here changes what it can see.
      </p>
      {saved && <p role="status" className="notice mb-4">Saved. Your companion will be there next time you open Dearly, on any device.</p>}
      {reset && <p role="status" className="notice mb-4">Your companion was removed. Make a new one whenever you like.</p>}
      <CompanionCreator initial={companion} entries={entries} hasSaved={!!companion} />
      {companion && (
        <form action={resetCompanion} className="mt-8">
          <details><summary className="link cursor-pointer list-none text-sm">Start over</summary>
            <p className="mt-2 mb-2 text-sm">This removes your companion and its choices. You can make a new one straight away.</p>
            <button className="btn-outline">Remove my companion</button>
          </details>
        </form>
      )}
    </div>
  );
}
