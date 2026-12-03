import Link from "next/link";
import { listEntries, type Entry } from "@/features/diary/data";
import { formatEntryDate, formatMonth } from "@/features/diary/format";
import { MovingLink } from "@/features/diary/open-link";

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
  const opens = latest ? `/diary/${latest.id}` : "/diary/new";

  return (
    <>
      {deleted && <p role="status" className="notice mb-4">Entry deleted.</p>}
      <section className="stage stage-cover" data-book>
        <h1>My Diary</h1>
        <p>Only you can read these pages.</p>
        <MovingLink href={opens} className="cover" moving="opening" label={latest ? "Open your diary at the latest page" : "Write your first page"}>
          <span className="cover-pages" aria-hidden="true" />
          <span className="cover-front">
            <span className="cover-play" aria-hidden="true" />
            <span className="cover-name">{latest ? (latest.title ?? formatEntryDate(latest.entry_date)) : "Your first page is waiting."}</span>
          </span>
        </MovingLink>
        <p className="cover-count">{entries.length} {entries.length === 1 ? "page" : "pages"}</p>
        <div className="rounds">
          <Link href="/diary/new" className="round" aria-label="Write an entry" title="Write an entry">+</Link>
          <Link href="/memory-lane" className="round" aria-label="Memory Lane" title="Memory Lane">❧</Link>
          <Link href="/letters" className="round" aria-label="Letters" title="Letters">✉</Link>
        </div>
      </section>

      {byMonth(entries).map(([month, list]) => (
        <section key={month} className="mt-8">
          <h2>{month}</h2>
          <ul className="leaves">
            {list.map((entry) => (
              <li key={entry.id}>
                <Link href={`/diary/${entry.id}`} className="leaf">
                  <span className="leaf-date">{formatEntryDate(entry.entry_date)}{entry.mood && ` · ${entry.mood}`}</span>
                  <strong>{entry.title ?? "Untitled"}</strong>
                  <span className="leaf-text">{entry.body_text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
