import Link from "next/link";
import { listEntries, type Entry } from "@/features/diary/data";
import { formatEntryDate, formatMonth } from "@/features/diary/format";

function byMonth(entries: Entry[]) {
  const months = new Map<string, Entry[]>();
  for (const entry of entries) {
    const month = formatMonth(entry.entry_date);
    months.set(month, [...(months.get(month) ?? []), entry]);
  }
  return [...months];
}

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const [{ deleted }, entries] = await Promise.all([searchParams, listEntries()]);
  const latest = entries[0];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>My Diary</h1>
          <p className="text-muted">Only you can read these pages.</p>
        </div>
        <Link href="/diary/new" className="btn">Write an entry</Link>
      </div>
      {deleted && <p role="status" className="notice mt-4">Entry deleted.</p>}
      {!latest ? (
        <div className="sheet mt-8 text-center">
          <p className="font-display text-2xl text-plum">Your first page is waiting.</p>
          <p className="mt-2 text-muted">Nothing here yet. Only you will see what you write.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            {byMonth(entries).map(([month, list]) => (
              <section key={month} className="mb-6">
                <h2 className="tag">{month}</h2>
                <ul>
                  {list.map((entry) => (
                    <li key={entry.id}>
                      <Link href={`/diary/${entry.id}`} className="rule-row group">
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-xl font-semibold break-words text-plum-dark group-hover:text-rose-ink">
                            {entry.title ?? "Untitled"}
                          </span>
                          <span className="line-clamp-1 text-sm break-all text-muted">{entry.body_text}</span>
                        </span>
                        <span className="text-sm text-muted">
                          {Number(entry.entry_date.slice(8))}
                          {entry.mood && ` · ${entry.mood}`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <article className="sheet hidden self-start md:block">
            <p className="tag">Latest · {formatEntryDate(latest.entry_date)}</p>
            <h2 className="mt-2 break-words">{latest.title ?? "Untitled"}</h2>
            <p className="ruled mt-3 line-clamp-8 font-display text-xl break-words whitespace-pre-wrap">{latest.body_text}</p>
          </article>
        </div>
      )}
    </>
  );
}
