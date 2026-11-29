/** Keyword search over entries already limited to their owner. Not semantic search. */
import type { DiaryEntry } from "./diary-store";

export type Order = "relevance" | "newest" | "oldest";

const normalise = (text: string) => text.toLocaleLowerCase().normalize("NFKC");

const COMMON = new Set(
  ("a an and are as at be been but by did do does for from had has have help how i in is it last me my of on or our " +
    "she he so that the their them there they this to was we were what when where which who why with you your about " +
    "can could would should tell find show write writing today day time went go some something anything ever").split(" "),
);

/** The meaningful words of a question, for a first search before asking the model. */
export function questionKeywords(question: string): string[] {
  return normalise(question)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2 && !COMMON.has(word));
}

export function searchEntries(
  entries: DiaryEntry[],
  keywords: string[],
  order: Order = "relevance",
  limit = 8,
): { entries: DiaryEntry[]; matched: boolean } {
  const words = [...new Set(keywords.flatMap((k) => normalise(k).split(/\s+/)).filter((w) => w.length > 1))];
  const scored = entries.map((entry) => {
    const title = normalise(entry.title ?? "");
    const rest = normalise(`${entry.body_text} ${entry.tags.join(" ")} ${entry.mood ?? ""}`);
    const score = words.reduce((sum, w) => sum + (title.includes(w) ? 3 : 0) + (rest.includes(w) ? 1 : 0), 0);
    return { entry, score };
  });

  const hits = scored.filter((item) => item.score > 0);
  // With no match, offer the entries in date order so the model can still read them.
  const pool = hits.length ? hits : scored;
  const byDate = (a: DiaryEntry, b: DiaryEntry) => b.entry_date.localeCompare(a.entry_date);
  pool.sort((a, b) =>
    order === "oldest" ? byDate(b.entry, a.entry)
    : order === "newest" ? byDate(a.entry, b.entry)
    : b.score - a.score || byDate(a.entry, b.entry),
  );
  return { entries: pool.slice(0, limit).map((item) => item.entry), matched: words.length === 0 || hits.length > 0 };
}
