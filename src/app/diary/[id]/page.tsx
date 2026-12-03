import Link from "next/link";
import { notFound } from "next/navigation";
import { FindDatesPanel } from "@/features/companion/find-dates-panel";
import { companionStatus } from "@/features/companion/server/consent";
import { deleteEntry } from "@/features/diary/actions";
import { getEntry } from "@/features/diary/data";
import { countLinkedReminders } from "@/features/reminders/data";
import { formatEntryDate, formatMonth } from "@/features/diary/format";
import { MovingLink } from "@/features/diary/open-link";
import { deleteDiaryPhoto } from "@/features/media/actions";
import { listDiaryPhotos } from "@/features/media/data";
import { PhotoUploader } from "@/features/media/photo-uploader";

export const maxDuration = 300;

export default async function EntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; failed?: string; photo?: string }>;
}) {
  const [{ id }, { saved, failed, photo }] = await Promise.all([params, searchParams]);
  const entry = await getEntry(id);
  if (!entry) notFound();
  const [{ enabled }, linked, media] = await Promise.all([companionStatus(), countLinkedReminders(entry.id), listDiaryPhotos(entry.id)]);

  return (
    <>
      {saved && <p role="status" className="mb-4 notice">Saved.</p>}
      {failed && <p role="alert" className="mb-4 text-red-700">The entry could not be deleted. Try again.</p>}
      {photo === "failed" && <p role="alert" className="mb-4 text-red-700">The photo could not be removed. Try again.</p>}
      <div className="reading" data-book>
        <div className="book">
          <div className="binder">
            <div className="leaf-page binder-left">
              <p className="leaf-day">
                <strong>{Number(entry.entry_date.slice(8))}</strong>
                <span>{formatMonth(entry.entry_date)}</span>
              </p>
              {entry.mood && <p className="scrap">feeling {entry.mood.toLowerCase()}</p>}
              {entry.tags.length > 0 && (
                <p className="mt-4 flex flex-wrap justify-center gap-2">
                  {entry.tags.map((tag) => (
                    <span key={tag} className="tag">{tag}</span>
                  ))}
                </p>
              )}
              {media.photos.length > 0 && (
                <ul className="snaps mt-6">
                  {media.photos.map((p) => (
                    <li key={p.id} className="polaroid">
                      {/* A signed, short-lived link to the person's own file. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.caption || "A photo on this entry"} />
                      {p.caption && <p>{p.caption}</p>}
                      <form action={deleteDiaryPhoto}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="entry" value={entry.id} />
                        <button className="snap-remove">Remove photo</button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <article className="leaf-page binder-right">
              <p className="clip-head">{formatEntryDate(entry.entry_date)}</p>
              <h1>{entry.title ?? "Untitled"}</h1>
              <p className="hand-lines">{entry.body_text}</p>
            </article>
          </div>
          <span className="binder-rings" aria-hidden="true"><i /><i /><i /></span>
          {/* The cover and two leaves that turn as the book opens. */}
          <span className="turns" aria-hidden="true"><i /><i /><i /></span>
        </div>

        <aside className="reading-side" aria-label="Page options">
          <div className="side-actions">
            <MovingLink href="/diary" className="btn-outline" moving="closing">Close the book</MovingLink>
            <Link href={`/diary/${entry.id}/edit`} className="btn">Edit</Link>
            <Link href={`/events?entry=${entry.id}`} className="btn-outline">Add an event</Link>
            <Link href={`/reminders?from=${entry.id}`} className="btn-outline">Add a reminder</Link>
            <details>
              <summary className="btn-outline list-none">Delete</summary>
              <form action={deleteEntry} className="sheet mt-2">
                <input type="hidden" name="id" value={entry.id} />
                <p className="mb-3">Delete this entry for good? This cannot be undone.</p>
                {linked > 0 && (
                  <p className="mb-3 text-sm">
                    {linked === 1 ? "1 reminder" : `${linked} reminders`} linked to this entry will be deleted too.
                    To keep {linked === 1 ? "it" : "them"}, choose &ldquo;Keep it independently&rdquo; on the{" "}
                    <Link href="/reminders" className="link">reminders page</Link> first.
                  </p>
                )}
                <button className="btn">Yes, delete it</button>
              </form>
            </details>
          </div>
          {media.ready && (
            <section className="sheet" aria-label="Photos">
              <h2>Photos</h2>
              <p className="mt-1 mb-3 text-xs text-muted">Only you can see these. The companion does not read photos.</p>
              <PhotoUploader entryId={entry.id} count={media.photos.length} />
            </section>
          )}
          {enabled ? (
            <FindDatesPanel entryId={entry.id} />
          ) : (
            <p className="text-sm text-muted">
              Want help spotting dates here? <Link href="/companion" className="link">Meet your companion</Link>.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
