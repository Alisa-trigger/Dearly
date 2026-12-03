import Link from "next/link";
import { listEntries, type Entry } from "@/features/diary/data";
import { formatEntryDate, formatMonth } from "@/features/diary/format";
import { MovingLink } from "@/features/diary/open-link";
import { Sticker } from "@/features/today/board/art";

const STICKERS = ["flower", "cup", "bread", "cat", "moon", "bag", "heart"] as const;
const short = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)).toLowerCase();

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
      <header className="desk-head">
        <h1>My <em>Diary</em></h1>
        <p>{entries.length} {entries.length === 1 ? "page" : "pages"} · Only you can read these pages.</p>
      </header>
      {deleted && <p role="status" className="notice mt-4">Entry deleted.</p>}
      <div className="shelf">
        <div>
          {!latest && <p className="empty-line">Your first page is waiting.</p>}
          {byMonth(entries).map(([month, list]) => (
            <section key={month} className="ruler">
              <h2>{month}</h2>
              <ol>
                {list.map((entry) => (
                  <li key={entry.id}>
                    <Link href={`/diary/${entry.id}`}>
                      <span className="min-w-0">
                        <span className="ruler-title">{entry.title ?? (entry.body_text.slice(0, 80) || "Untitled")}</span>
                        <span className="ruler-date">{short(entry.entry_date)}</span>
                      </span>
                      {entry.mood ? <span className="ruler-pill">{entry.mood.toLowerCase()}</span> : <span />}
                      <span className="ruler-thumb"><Sticker kind={STICKERS[(new Date(`${entry.entry_date}T00:00:00Z`).getUTCDay() + 6) % 7]} /></span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <aside className="shelf-book" data-book>
          <MovingLink href={opens} className="cover" moving="opening" label={latest ? "Open your diary at the latest page" : "Write your first page"}>
            <span className="cover-pages" aria-hidden="true" />
            <span className="cover-front">
              <Sticker kind="flower" />
              <span className="cover-name">{latest ? (latest.title ?? formatEntryDate(latest.entry_date)) : "Your first page"}</span>
            </span>
          </MovingLink>
          <Link href="/diary/new" className="btn">Write an entry</Link>
        </aside>
      </div>
    </>
  );
}
