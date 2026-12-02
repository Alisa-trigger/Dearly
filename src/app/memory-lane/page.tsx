import Link from "next/link";
import { categoryLabel, formatTime } from "@/features/events/format";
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

  return (
    <div className="mx-auto max-w-3xl">
      <h1>Memory Lane</h1>
      <p className="mt-1 text-muted">Your own diary entries and the events and milestones you can see, in the order they happened. Private entries stay private: only you see them here.</p>

      <nav aria-label="Years" className="mt-4 flex flex-wrap gap-2">
        {years.map((y) => (
          <Link key={y} href={`/memory-lane?year=${y}`} aria-current={y === year ? "page" : undefined}
            className={y === year ? "btn !px-3 !py-1" : "btn-outline !px-3 !py-1"}>{y}</Link>
        ))}
      </nav>
      {!eventsReady && <p role="status" className="notice mt-4">Events are not set up yet, so only diary entries show.</p>}

      {months.length === 0 ? (
        <div className="sheet mt-6">
          <h2>Nothing in {year} yet</h2>
          <p className="mt-1 text-muted">Write a diary entry, or add an event or a milestone, and it will appear here on its date.</p>
          <p className="mt-3 flex gap-3"><Link href="/diary/new" className="btn">Write an entry</Link><Link href="/events" className="btn-outline">Add a milestone</Link></p>
        </div>
      ) : (
        <div className="lane mt-8">
          {months.map(({ month, items }) => (
            <section key={month} aria-label={monthName(month)} className="lane-month">
              <h2 className="lane-heading">{monthName(month)}</h2>
              <ol className="flex flex-col gap-4">
                {items.map((item) =>
                  item.kind === "entry" ? (
                    <li key={`e-${item.id}`} className="lane-item lane-entry">
                      <span className="lane-date">{dayName(item.date)}</span>
                      <Link href={`/diary/${item.id}`} className="lane-paper">
                        <strong>{item.title || "Untitled entry"}</strong>
                        <span className="mt-1 block text-sm">{item.excerpt}</span>
                        <span className="tag mt-2">Private</span>
                      </Link>
                    </li>
                  ) : (
                    <li key={`v-${item.occurrence.event_id}-${item.date}`} className={`lane-item ${item.occurrence.category === "milestone" ? "lane-milestone" : "lane-event"}`}>
                      <span className="lane-date">{dayName(item.date)}</span>
                      <div className="lane-paper">
                        <strong>{item.occurrence.title}</strong>
                        <span className="mt-1 block text-sm text-muted">
                          {categoryLabel(item.occurrence.category)}
                          {item.occurrence.starts_at ? ` · ${formatTime(item.occurrence.starts_at)}` : ""}
                          {item.occurrence.location ? ` · ${item.occurrence.location}` : ""}
                        </span>
                        {item.occurrence.space_name && <span className="tag mt-2">Shared · {item.occurrence.space_name}</span>}
                      </div>
                    </li>
                  ),
                )}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
