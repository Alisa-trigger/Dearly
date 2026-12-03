import Link from "next/link";
import { categoryLabel, formatTime } from "@/features/events/format";
import { Carousel } from "@/features/memory-lane/carousel";
import { laneForYear } from "@/features/memory-lane/data";

type Search = { year?: string };

const todayInKarachi = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
const monthName = (month: string) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
const dayName = (date: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export default async function MemoryLanePage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const today = todayInKarachi();
  const thisYear = Number(today.slice(0, 4));
  const asked = Number(params.year);
  const year = Number.isInteger(asked) && asked >= 1900 && asked <= thisYear + 5 ? asked : thisYear;
  const { months, years, eventsReady } = await laneForYear(year, Math.max(thisYear, year));

  // A memory has already happened: what is still to come belongs under Plans.
  const items = months.flatMap(({ items }) => items).filter((item) => item.date <= today);

  return (
    <div className="stage stage-lane">
      <h1>Memory Lane</h1>
      <p>{items.length} {items.length === 1 ? "page" : "pages"} · newest first</p>
      <p>Private entries stay private: only you see them here.</p>

      <nav aria-label="Years" className="years">
        {years.map((y) => (
          <Link key={y} href={`/memory-lane?year=${y}`} aria-current={y === year ? "page" : undefined}>{y}</Link>
        ))}
      </nav>
      {!eventsReady && <p role="status" className="notice mt-4 text-ink">Events are not set up yet, so only diary entries show.</p>}

      {items.length === 0 ? (
        <div className="sheet mx-auto mt-8 max-w-md text-ink">
          <h2>Nothing in {year} yet</h2>
          <p className="mt-1 text-muted">Write a diary entry, or add an event or a milestone, and it will appear here on its date.</p>
          <p className="mt-3 flex flex-wrap justify-center gap-3"><Link href="/diary/new" className="btn">Write an entry</Link><Link href="/events" className="btn-outline">Add a milestone</Link></p>
        </div>
      ) : (
        <Carousel key={year} count={items.length}>
          {items.map((item) =>
            item.kind === "entry" ? (
              <li key={`e-${item.id}`} className="memory">
                <Link href={`/diary/${item.id}`}>
                  <span className="memory-date">{dayName(item.date)} · {monthName(item.date.slice(0, 7))}</span>
                  <strong>{item.title || "Untitled entry"}</strong>
                  <span className="memory-text">{item.excerpt}</span>
                  <span className="tag">Private</span>
                </Link>
              </li>
            ) : (
              <li key={`v-${item.occurrence.event_id}-${item.date}`} className={`memory ${item.occurrence.category === "milestone" ? "memory-milestone" : "memory-event"}`}>
                <div>
                  <span className="memory-date">{dayName(item.date)} · {monthName(item.date.slice(0, 7))}</span>
                  <strong>{item.occurrence.title}</strong>
                  <span className="memory-text">
                    {categoryLabel(item.occurrence.category)}
                    {item.occurrence.starts_at ? ` · ${formatTime(item.occurrence.starts_at)}` : ""}
                    {item.occurrence.location ? ` · ${item.occurrence.location}` : ""}
                  </span>
                  {item.occurrence.space_name && <span className="tag">Shared · {item.occurrence.space_name}</span>}
                </div>
              </li>
            ),
          )}
        </Carousel>
      )}
    </div>
  );
}
