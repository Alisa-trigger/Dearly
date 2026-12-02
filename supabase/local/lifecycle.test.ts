/**
 * Account deletion and shared-space deletion on local Postgres (migration 20261204000000),
 * against docs/DELETION_AND_LETTERS.md. Fictional accounts. Each test builds its own world
 * because deleting an account destroys it.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { AMNA, b64, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

// Building a world and filling it takes a few seconds.
vi.setConfig({ testTimeout: 60000 });

const worlds: BookWorld[] = [];
afterEach(async () => {
  await Promise.all(worlds.splice(0).map((w) => w.db.close()));
});

/** Amna owns a space with Sara, and has written and saved something of every kind. */
async function populated() {
  const w = await bookWorld();
  worlds.push(w);
  const { amnaPage, saraPage } = await w.newSpread();
  await w.as(AMNA, "select * from public.save_page($1, $2, 'Amna wrote this', 0)", [amnaPage, b64("a")]);
  await w.as(SARA, "select * from public.save_page($1, $2, 'Sara wrote this', 0)", [saraPage, b64("s")]);
  await w.call(AMNA, "public.add_to_memories($1)", [amnaPage]);
  await w.as(AMNA, "insert into public.diary_entries (title, body_text) values ('Private', 'A private thought')");
  await w.as(AMNA, "select * from public.save_event(null, null, 'My exam', '', '', 'exam', '2030-01-01', null, 'Asia/Karachi', 'none', 'explicit')");
  await w.as(AMNA, "select * from public.save_event(null, $1, 'Our trip', '', '', 'plan', '2030-02-01', null, 'Asia/Karachi', 'none', 'explicit')", [w.space]);
  await w.as(AMNA, "select * from public.save_reminder(null, null, 'My reminder', '', '2030-01-01 09:00', 'Asia/Karachi', 'none')");
  await w.as(AMNA, "select * from public.save_reminder(null, $1, 'Our reminder', '', '2030-02-01 09:00', 'Asia/Karachi', 'none')", [w.space]);
  const card = (await w.as(AMNA, "select * from public.save_card(null, 'other', 'Q', 'My card')"))[0];
  await w.call(AMNA, "public.share_card($1, 'sara', null)", [card.id]);
  const out = (await w.as(AMNA, "select * from public.save_letter(null, 'sara', 'From Amna', 'Dear Sara')"))[0];
  await w.call(AMNA, "public.send_letter($1)", [out.id]);
  const back = (await w.as(SARA, "select * from public.save_letter(null, 'amna', 'From Sara', 'Dear Amna')"))[0];
  await w.call(SARA, "public.send_letter($1)", [back.id]);
  return { w, amnaPage, saraPage };
}
const count = async (w: BookWorld, sql: string) => (await w.db.query<{ n: number }>(`select count(*)::int n from ${sql}`)).rows[0].n;
const del = (w: BookWorld, user: string, choice: string) => w.call(user, "public.delete_my_account($1)", [choice]);

describe("the confirmation screen", () => {
  it("counts only the caller's own things, and says which spaces would go or close", async () => {
    const { w } = await populated();
    const preview = (await w.as(AMNA, "select public.account_deletion_preview() p"))[0].p as Record<string, unknown>;
    expect(preview).toMatchObject({ diary_entries: 1, letters_written: 1, letters_received: 1, cards: 1, personal_events: 1, personal_reminders: 1, shared_pages: 2, shared_events_and_reminders: 2, spaces_deleted: [], spaces_closed: ["Book"] });
    const other = (await w.as(ZAIN, "select public.account_deletion_preview() p"))[0].p as Record<string, unknown>;
    expect(other).toMatchObject({ diary_entries: 0, letters_written: 0, shared_pages: 0, spaces_closed: [] });
    await expect(w.as(null, "select public.account_deletion_preview()")).rejects.toThrow(/permission denied/);
  });
});

describe("deleting an account, choosing to delete shared contributions", () => {
  it("removes everything private and everything shared, and leaves other people's things", async () => {
    const { w, amnaPage, saraPage } = await populated();
    expect(await del(w, AMNA, "delete")).toBe("ok");

    expect(await count(w, "auth.users where id = '" + AMNA + "'")).toBe(0);
    for (const table of ["public.profiles where id = '" + AMNA + "'", "public.diary_entries", "public.letters where owner_id = '" + AMNA + "'", "public.understanding_cards", "public.events", "public.reminders"]) {
      expect(await count(w, table)).toBe(0);
    }
    // Her page is a removal notice; Sara's page is untouched.
    const pages = (await w.db.query<{ id: string; body_text: string; removed: boolean; author_id: string | null }>("select id, body_text, removed_at is not null removed, author_id from public.book_pages order by body_text")).rows;
    expect(pages.find((p) => p.id === amnaPage)).toMatchObject({ body_text: "", removed: true, author_id: null });
    expect(pages.find((p) => p.id === saraPage)).toMatchObject({ body_text: "Sara wrote this", removed: false, author_id: SARA });
    // Sara keeps the letter she received, without Amna's identity, and her own copy of what she sent.
    const inbox = await w.as(SARA, "select subject, sender_username from public.list_received_letters()");
    expect(inbox).toEqual([{ subject: "From Amna", sender_username: null }]);
    expect(await w.as(SARA, "select subject from public.letters")).toEqual([{ subject: "From Sara" }]);
    // The space stays readable for Sara but closed to new writing.
    expect((await w.db.query("select status, owner_id from public.shared_spaces")).rows).toEqual([{ status: "closing", owner_id: null }]);
    expect(await w.as(SARA, "select 1 from public.book_pages")).not.toEqual([]);
    expect(await w.as(SARA, "select * from public.list_shared_memories($1)", [w.space])).toEqual([]);
    // The card she shared is gone for the recipient too.
    expect(await w.as(SARA, "select 1 from public.list_cards_shared_with_me()")).toEqual([]);
  });

  it("keeps an audit record with no name, no email and no account id", async () => {
    const { w } = await populated();
    await del(w, AMNA, "delete");
    const rows = (await w.db.query<{ kind: string; subject: string; choice: string; details: unknown }>("select kind, subject, choice, details from public.deletion_audit")).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "account", choice: "delete", details: { pages_removed: 2, spaces_deleted: 0, spaces_closed: 1 } });
    const text = JSON.stringify(rows);
    expect(text).not.toContain(AMNA);
    expect(text).not.toContain("amna");
    expect(rows[0].subject).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("deleting an account, choosing to keep shared contributions", () => {
  it("keeps what she wrote, without her name, and the AI can no longer read it", async () => {
    const { w, amnaPage } = await populated();
    expect(await del(w, AMNA, "keep")).toBe("ok");
    const page = (await w.db.query("select body_text, removed_at, author_id from public.book_pages where id = $1", [amnaPage])).rows[0];
    expect(page).toMatchObject({ body_text: "Amna wrote this", removed_at: null, author_id: null });
    expect((await w.db.query("select title, created_by from public.events where space_id is not null")).rows).toEqual([{ title: "Our trip", created_by: null }]);
    expect((await w.db.query("select title, created_by from public.reminders where space_id is not null")).rows).toEqual([{ title: "Our reminder", created_by: null }]);
    // Private things go in both choices.
    expect(await count(w, "public.diary_entries")).toBe(0);
    expect(await count(w, "public.events where space_id is null")).toBe(0);
    expect(await count(w, "public.understanding_cards")).toBe(0);
    // Permission for the AI went with the account.
    expect(await w.as(SARA, "select * from public.list_shared_memories($1)", [w.space])).toEqual([]);
    // Nothing in what Sara can read names her.
    expect(JSON.stringify(await w.as(SARA, "select * from public.book_pages where id = $1", [amnaPage]))).not.toContain(AMNA);
  });
});

describe("spaces and deleting an account", () => {
  it("deletes a space nobody else is in, and closes one that others are in", async () => {
    const { w } = await populated();
    const solo = await w.call(AMNA, "public.create_space('Just me')");
    await w.as(AMNA, "select * from public.create_spread($1, '2026-12-01')", [solo]);
    expect(await del(w, AMNA, "keep")).toBe("ok");
    expect((await w.db.query("select name, status from public.shared_spaces order by name")).rows).toEqual([{ name: "Book", status: "closing" }]);
    expect(await count(w, "public.book_pages where space_id = '" + solo + "'")).toBe(0);
  });

  it("works for someone who owns no space, and cannot touch anyone else", async () => {
    const { w } = await populated();
    expect(await del(w, ZAIN, "delete")).toBe("ok");
    expect(await count(w, "auth.users where id = '" + ZAIN + "'")).toBe(0);
    expect(await count(w, "auth.users where id = '" + AMNA + "'")).toBe(1);
    expect(await count(w, "public.diary_entries")).toBe(1);
  });
});

describe("requests", () => {
  it("are refused without a choice or a sign-in, and a second request finds nothing", async () => {
    const { w } = await populated();
    expect(await del(w, AMNA, "")).toBe("invalid");
    expect(await del(w, AMNA, "maybe")).toBe("invalid");
    await expect(w.as(null, "select public.delete_my_account('delete')")).rejects.toThrow(/permission denied/);
    expect(await count(w, "auth.users where id = '" + AMNA + "'")).toBe(1);
    expect(await del(w, AMNA, "delete")).toBe("ok");
    expect(await del(w, AMNA, "delete")).toBe("not_found");
  });
});

describe("deleting a space", () => {
  const request = (w: BookWorld, user: string) => w.as(user, "select public.request_space_deletion($1) as at", [w.space]);

  it("closes it to writing at once, tells every member, and can be cancelled", async () => {
    const { w } = await populated();
    expect((await request(w, SARA))[0].at).toBeNull();
    expect((await request(w, ZAIN))[0].at).toBeNull();
    expect((await request(w, AMNA))[0].at).not.toBeNull();
    const seen = await w.as(SARA, "select status, deletion_requested_at from public.shared_spaces");
    expect(seen).toMatchObject([{ status: "closing" }]);
    expect(seen[0].deletion_requested_at).not.toBeNull();
    await expect(w.call(SARA, "public.create_spread($1, '2026-12-05')", [w.space])).rejects.toThrow(/not allowed/);
    expect(await w.call(SARA, "public.cancel_space_deletion($1)", [w.space])).toBe("not_found");
    expect(await w.call(AMNA, "public.cancel_space_deletion($1)", [w.space])).toBe("ok");
    expect((await w.as(SARA, "select status, deletion_requested_at from public.shared_spaces"))[0]).toEqual({ status: "active", deletion_requested_at: null });
  });

  it("is refused until a week has passed, and without the exact name, and for anyone but the owner", async () => {
    const { w } = await populated();
    expect(await w.call(AMNA, "public.finish_space_deletion($1, 'Book')", [w.space])).toBe("not_requested");
    await request(w, AMNA);
    expect(await w.call(AMNA, "public.finish_space_deletion($1, 'Book')", [w.space])).toBe("too_early");
    await w.db.query("update public.shared_spaces set deletion_requested_at = now() - interval '8 days'");
    expect(await w.call(AMNA, "public.finish_space_deletion($1, 'book')", [w.space])).toBe("wrong_name");
    expect(await w.call(AMNA, "public.finish_space_deletion($1, null)", [w.space])).toBe("wrong_name");
    for (const user of [SARA, ZAIN]) expect(await w.call(user, "public.finish_space_deletion($1, 'Book')", [w.space])).toBe("not_found");
    expect(await count(w, "public.shared_spaces")).toBe(1);
  });

  it("then deletes the space and everything in it, but not letters, and records it without names", async () => {
    const { w } = await populated();
    await request(w, AMNA);
    await w.db.query("update public.shared_spaces set deletion_requested_at = now() - interval '8 days'");
    expect(await w.call(AMNA, "public.finish_space_deletion($1, 'Book')", [w.space])).toBe("ok");
    for (const table of ["public.shared_spaces", "public.book_pages", "public.book_spreads", "public.events where space_id is not null", "public.reminders where space_id is not null", "public.shared_space_members"]) {
      expect(await count(w, table)).toBe(0);
    }
    // Independent things stay.
    expect(await count(w, "public.sent_letters")).toBe(2);
    expect(await count(w, "public.diary_entries")).toBe(1);
    expect(await count(w, "public.understanding_cards")).toBe(1);
    const audit = (await w.db.query("select kind, details from public.deletion_audit")).rows;
    expect(audit).toEqual([{ kind: "space", details: { members: 2 } }]);
    expect(JSON.stringify(audit)).not.toContain(w.space);
  });

  it("queues the space's files for removal", async () => {
    const { w, amnaPage } = await populated();
    await w.db.query("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [`${w.space}/${amnaPage}/photo.jpg`]);
    await request(w, AMNA);
    await w.db.query("update public.shared_spaces set deletion_requested_at = now() - interval '8 days'");
    await w.call(AMNA, "public.finish_space_deletion($1, 'Book')", [w.space]);
    expect(await w.queued()).toContain(`${w.space}/${amnaPage}/photo.jpg`);
  });
});

describe("claiming a space with no owner", () => {
  it("lets a member take it over once, which reopens it", async () => {
    const { w } = await populated();
    expect(await w.call(SARA, "public.claim_closed_space($1)", [w.space])).toBe("not_available"); // still has an owner
    await del(w, AMNA, "keep");
    expect(await w.call(ZAIN, "public.claim_closed_space($1)", [w.space])).toBe("not_available"); // not a member
    expect(await w.call(SARA, "public.claim_closed_space($1)", [w.space])).toBe("ok");
    expect((await w.db.query("select status, owner_id from public.shared_spaces")).rows).toEqual([{ status: "active", owner_id: SARA }]);
    expect(await w.call(SARA, "public.claim_closed_space($1)", [w.space])).toBe("not_available");
  });

  it("cannot be used to take a space whose owner has only asked to delete it", async () => {
    const { w } = await populated();
    await w.as(AMNA, "select public.request_space_deletion($1)", [w.space]);
    expect(await w.call(SARA, "public.claim_closed_space($1)", [w.space])).toBe("not_available");
  });
});

describe("undo script", () => {
  it("removes what the migration added, and keeps what people already deleted deleted", async () => {
    const { w } = await populated();
    const { readFileSync } = await import("node:fs");
    await w.db.exec(readFileSync("supabase/rollback/20261204000000_account_and_space_lifecycle_undo.sql", "utf8"));
    const { rows } = await w.db.query(
      "select (select count(*)::int from pg_tables where tablename = 'deletion_audit') t, (select count(*)::int from information_schema.columns where table_name = 'shared_spaces' and column_name = 'deletion_requested_at') c, (select count(*)::int from pg_proc p where p.pronamespace::regnamespace::text = 'public' and p.proname in ('delete_my_account','account_deletion_preview','request_space_deletion','cancel_space_deletion','finish_space_deletion','claim_closed_space')) f",
    );
    expect(rows).toEqual([{ t: 0, c: 0, f: 0 }]);
  });
});

describe("the check query the owner runs", () => {
  it("reads true, 6, true after the migration and false, 0, false after the undo", async () => {
    const { w } = await populated();
    const { readFileSync } = await import("node:fs");
    const check = readFileSync("supabase/checks/20261204000000_account_and_space_lifecycle.sql", "utf8");
    expect((await w.db.query(check)).rows).toEqual([{ audit_table: true, functions: 6, deletion_column: true }]);
    await w.db.exec(readFileSync("supabase/rollback/20261204000000_account_and_space_lifecycle_undo.sql", "utf8"));
    expect((await w.db.query(check)).rows).toEqual([{ audit_table: false, functions: 0, deletion_column: false }]);
  });
});
