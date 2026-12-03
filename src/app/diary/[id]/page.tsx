import Link from "next/link";
import { notFound } from "next/navigation";
import { FindDatesPanel } from "@/features/companion/find-dates-panel";
import { companionStatus } from "@/features/companion/server/consent";
import { deleteEntry } from "@/features/diary/actions";
import { getEntry } from "@/features/diary/data";
import { countLinkedReminders } from "@/features/reminders/data";
import { formatEntryDate, formatMonth } from "@/features/diary/format";
import { MovingLink } from "@/features/diary/open-link";
import { DayArt } from "@/features/today/art";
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
      <div className="stage stage-binder" data-book>
        <MovingLink href="/diary" className="binder-close" moving="closing">Close the book</MovingLink>
        <div className="binder">
          <div className="leaf-page binder-left">
            {media.photos.length > 0 ? (
              <ul className="snaps">
                {media.photos.map((p) => (
                  <li key={p.id} className="polaroid">
                    {/* A signed, short-lived link to the person's own file. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.caption || "A photo on this entry"} loading="lazy" />
                    {p.caption && <p>{p.caption}</p>}
                    <form action={deleteDiaryPhoto}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="entry" value={entry.id} />
                      <button className="snap-remove">Remove photo</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <figure className="polaroid snap-art">
                <DayArt />
                <figcaption>{formatEntryDate(entry.entry_date)}</figcaption>
              </figure>
            )}
            {entry.mood && <p className="scrap">feeling {entry.mood.toLowerCase()}</p>}
          </div>
          <span className="binder-rings" aria-hidden="true"><i /><i /><i /></span>
          <article className="leaf-page binder-right">
            <p className="clip-head">
              {formatMonth(entry.entry_date)} | {formatEntryDate(entry.entry_date)}
              {entry.mood && ` · ${entry.mood}`}
            </p>
            <h1>{entry.title ?? "Untitled"}</h1>
            <p className="hand-lines">{entry.body_text}</p>
            {entry.tags.length > 0 && (
              <p className="mt-4 flex flex-wrap gap-2">
                {entry.tags.map((tag) => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
              </p>
            )}
          </article>
          <span className="binder-lid" aria-hidden="true" />
        </div>
      </div>
      {media.ready && (
        <section className="sheet mt-4" aria-label="Photos">
          <h2>Photos</h2>
          <p className="mt-1 text-sm text-muted">Only you can see these. The companion does not read photos.</p>
          <div className="mt-4"><PhotoUploader entryId={entry.id} count={media.photos.length} /></div>
        </section>
      )}
      <div className="mt-4 flex flex-wrap items-start gap-4">
        <Link href={`/diary/${entry.id}/edit`} className="btn">Edit</Link>
        <Link href={`/events?entry=${entry.id}`} className="btn-outline">Add an event</Link>
        <Link href={`/reminders?from=${entry.id}`} className="btn-outline">Add a reminder</Link>
        <details>
          <summary className="btn-outline list-none">Delete</summary>
          <form action={deleteEntry} className="sheet mt-3">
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
      {enabled ? (
        <FindDatesPanel entryId={entry.id} />
      ) : (
        <p className="mt-6 text-sm text-muted">
          Want help spotting dates here? <Link href="/companion" className="link">Meet your companion</Link>.
        </p>
      )}
    </>
  );
}
