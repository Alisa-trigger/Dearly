import type { BookWorld } from "./book-world";

export type Extra = {
  id?: string | null; space?: string | null; zone?: string; repeat?: string; entry?: string | null;
  page?: string | null; pages?: string[]; event?: string | null; notes?: string;
};

/** Small wrappers for the reminder functions, bound to a world that is created in beforeAll. */
export function reminderHelpers(world: () => BookWorld) {
  // Once the events migration is loaded, save_reminder takes a list of source pages and an event.
  let multi: boolean | null = null;
  const takesPageList = async () =>
    (multi ??= (await world().db.query("select 1 from pg_proc where proname = 'save_reminder' and pronargs = 10")).rows.length > 0);

  async function save(user: string, title: string, local: string, x: Extra = {}) {
    const head = [x.id ?? null, x.space ?? null, title, x.notes ?? "", local, x.zone ?? "Asia/Karachi", x.repeat ?? "none", x.entry ?? null];
    const rows = (await takesPageList())
      ? await world().as(user, "select * from public.save_reminder($1, $2, $3, $4, $5::timestamp, $6, $7, $8, $9::uuid[], $10)",
          [...head, x.pages ?? (x.page ? [x.page] : null), x.event ?? null])
      : await world().as(user, "select * from public.save_reminder($1, $2, $3, $4, $5::timestamp, $6, $7, $8, $9)", [...head, x.page ?? null]);
    return rows[0] as { status: string; id: string };
  }
  const get = async (id: string) =>
    (await world().db.query<{ due: string; status: string; occurrence: number; title: string }>(
      "select to_char(due_at at time zone timezone, 'YYYY-MM-DD HH24:MI') as due, status, occurrence, title from public.reminders where id = $1", [id])).rows[0];
  const complete = async (user: string, id: string) => {
    const { due_at } = (await world().db.query<{ due_at: string }>("select due_at::text from public.reminders where id = $1", [id])).rows[0];
    return world().call(user, "public.complete_reminder($1, $2::timestamptz)", [id, due_at]);
  };
  const seen = async (user: string) => (await world().as(user, "select title from public.reminders order by title")).map((r) => r.title);
  const entry = async (user: string, body: string) =>
    (await world().as(user, "insert into public.diary_entries (body_text) values ($1) returning id", [body]))[0].id as string;
  return { save, get, complete, seen, entry };
}
