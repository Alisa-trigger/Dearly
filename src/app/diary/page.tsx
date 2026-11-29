import Link from "next/link";
import { listEntries } from "@/features/diary/data";
import { formatEntryDate } from "@/features/diary/format";

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, entries] = await Promise.all([searchParams, listEntries()]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-plum">My Diary</h1>
        <Link href="/diary/new" className="btn">Write an entry</Link>
      </div>
      {deleted && <p role="status" className="mt-4 rounded-xl bg-blush px-3 py-2">Entry deleted.</p>}
      {entries.length === 0 ? (
        <div className="card mt-6 text-center">
          <p className="font-display text-xl text-plum">Your first page is waiting.</p>
          <p className="mt-2 text-muted">Nothing here yet. Only you will see what you write.</p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={`/diary/${entry.id}`} className="card block transition-colors hover:border-rose">
                <p className="text-sm text-muted">
                  {formatEntryDate(entry.entry_date)}
                  {entry.mood && ` · ${entry.mood}`}
                </p>
                <h2 className="mt-1 text-xl font-semibold break-words text-plum">{entry.title ?? "Untitled"}</h2>
                <p className="mt-1 line-clamp-2 break-words text-muted">{entry.body_text}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
