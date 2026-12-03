/** Dates for the Today book. All dates are YYYY-MM-DD. */
const DAY = 86_400_000;
const shift = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** Monday to Sunday of the week holding `today`. */
export function weekOf(today: string): string[] {
  const fromMonday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => shift(today, i - fromMonday));
}

/** Days written in a row, ending today, or yesterday while today is still unwritten. */
export function streak(written: Iterable<string>, today: string): number {
  const days = new Set(written);
  let day = days.has(today) ? today : shift(today, -1);
  let count = 0;
  while (days.has(day)) {
    count++;
    day = shift(day, -1);
  }
  return count;
}

/** A fixed list, not AI: the same prompt all day, another tomorrow. */
export const PROMPTS = [
  "What is one small thing someone did that you want to remember?",
  "Who did you think of today, and why?",
  "What have you been meaning to say, and to whom?",
  "Describe one moment from today as if it were a photograph.",
  "What are you looking forward to?",
  "What felt a little heavy today? You do not have to fix it.",
  "What did you share with someone this week?",
];
export const promptFor = (today: string) => Math.floor(Date.parse(today) / DAY) % PROMPTS.length;
