const formatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** Formats a calendar date (YYYY-MM-DD) without shifting it between time zones. */
export const formatEntryDate = (date: string) => formatter.format(new Date(`${date}T00:00:00Z`));
