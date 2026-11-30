/** Chooses earlier entries worth looking back at. Uses dates only; no AI. */
export type Dated = { id: string; entry_date: string };
export type Rediscovery = { id: string; label: string };

const DAY = 86_400_000;

export function rediscover(entries: Dated[], today: string, limit = 3): Rediscovery[] {
  const year = Number(today.slice(0, 4));
  const past = entries.filter((entry) => entry.entry_date < today).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const picks: Rediscovery[] = [];
  const add = (entry: Dated | undefined, label: string) => {
    if (entry && picks.length < limit && !picks.some((pick) => pick.id === entry.id)) picks.push({ id: entry.id, label });
  };

  for (const entry of past) {
    const years = year - Number(entry.entry_date.slice(0, 4));
    if (years > 0 && entry.entry_date.slice(5) === today.slice(5)) {
      add(entry, years === 1 ? "A year ago today" : `${years} years ago today`);
    }
  }
  const lastMonth = new Date(`${today}T00:00:00Z`);
  lastMonth.setUTCMonth(lastMonth.getUTCMonth() - 1);
  add(past.find((entry) => entry.entry_date === lastMonth.toISOString().slice(0, 10)), "A month ago today");

  // One older entry, the same all day and different tomorrow.
  const old = past.filter((entry) => Date.parse(today) - Date.parse(entry.entry_date) > 30 * DAY);
  if (old.length) add(old[Math.floor(Date.parse(today) / DAY) % old.length], "From a while ago");
  return picks;
}
