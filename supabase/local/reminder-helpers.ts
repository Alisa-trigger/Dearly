import type { BookWorld } from "./book-world";

export type Extra = { id?: string | null; space?: string | null; zone?: string; repeat?: string; entry?: string | null; page?: string | null; notes?: string };

/** Small wrappers for the reminder functions, bound to a world that is created in beforeAll. */
export function reminderHelpers(world: () => BookWorld) {
  async function save(user: string, title: string, local: string, x: Extra = {}) {
    const rows = await world().as(user, "select * from public.save_reminder($1, $2, $3, $4, $5::timestamp, $6, $7, $8, $9)",
      [x.id ?? null, x.space ?? null, title, x.notes ?? "", local, x.zone ?? "Asia/Karachi", x.repeat ?? "none", x.entry ?? null, x.page ?? null]);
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
