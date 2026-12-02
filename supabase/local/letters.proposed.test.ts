/**
 * Letters on local Postgres (migration 20261203000000), against the approved policy in
 * docs/DELETION_AND_LETTERS.md. Fictional accounts: Amna and Sara share a space, Zain is a stranger.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());
beforeEach(() => w.db.exec("delete from public.letters; delete from public.sent_letters; delete from private.rate_events"));

async function draft(user: string, to: string | null, subject = "Dear you", body = "I have been thinking of the lake.", id: string | null = null) {
  const rows = await w.as(user, "select * from public.save_letter($1, $2, $3, $4)", [id, to, subject, body]);
  return rows[0] as { status: string; id: string };
}
const send = (user: string, id: string) => w.call(user, "public.send_letter($1)", [id]);
const inbox = (user: string) => w.as(user, "select * from public.list_received_letters()");
const opened = async (user: string, id: string) => (await w.as(user, "select * from public.open_received_letter($1)", [id]))[0];
const originals = (user: string) => w.as(user, "select subject, status from public.letters order by subject");
const copies = async () => (await w.db.query<{ subject: string; body_text: string }>("select subject, body_text from public.sent_letters order by subject")).rows;

describe("drafts", () => {
  it("belong to their writer, who can save, change and delete them", async () => {
    const made = await draft(AMNA, "sara");
    expect(made.status).toBe("ok");
    expect(await draft(AMNA, "sara", "Changed", "New words.", made.id)).toMatchObject({ status: "ok", id: made.id });
    expect(await originals(AMNA)).toEqual([{ subject: "Changed", status: "draft" }]);
    // The draft remembers who it is for, so reopening it shows the recipient.
    expect((await w.as(AMNA, "select recipient_username from public.letters where id = $1", [made.id]))[0].recipient_username).toBe("sara");
    await draft(AMNA, null, "Changed", "New words.", made.id);
    expect((await w.as(AMNA, "select recipient_username from public.letters where id = $1", [made.id]))[0].recipient_username).toBeNull();
    await draft(AMNA, "sara", "Changed", "New words.", made.id);
    expect(await originals(SARA)).toEqual([]);
    expect(await originals(ZAIN)).toEqual([]);
    expect(await w.call(AMNA, "public.delete_letter($1)", [made.id])).toBe("ok");
    expect(await originals(AMNA)).toEqual([]);
  });

  it("can be kept without a recipient, as a private unsent letter, and never sent that way", async () => {
    const unsent = await draft(AMNA, null, "Things I could not say", "Words only for me.");
    expect(unsent.status).toBe("ok");
    expect(await send(AMNA, unsent.id)).toBe("no_recipient");
    expect(await inbox(SARA)).toEqual([]);
  });

  it("cannot be read, changed, sent or deleted by anyone else, even by id", async () => {
    const mine = await draft(AMNA, "sara", "Secret draft", "Private words.");
    for (const user of [SARA, ZAIN]) {
      // No recipient here, so the answer is about the draft: it is not theirs, and looks absent.
      expect(await draft(user, null, "x", "y", mine.id)).toMatchObject({ status: "not_found" });
      expect(await send(user, mine.id)).toBe("not_found");
      expect(await w.call(user, "public.delete_letter($1)", [mine.id])).toBe("not_found");
      expect(await w.as(user, "select * from public.letters where id = $1", [mine.id])).toEqual([]);
    }
    await expect(w.as(null, "select * from public.letters")).rejects.toThrow(/permission denied/);
    await expect(w.as(AMNA, "insert into public.letters (owner_id, body_text) values ($1, 'direct')", [AMNA])).rejects.toThrow(/permission denied/);
    await expect(w.as(AMNA, "update public.letters set status = 'sent'")).rejects.toThrow(/permission denied/);
  });

  it("refuses bad input and recipients who share no space", async () => {
    expect(await draft(AMNA, "sara", "x".repeat(201))).toMatchObject({ status: "invalid" });
    expect(await draft(AMNA, "sara", "ok", "x".repeat(20001))).toMatchObject({ status: "invalid" });
    expect(await draft(AMNA, "zain")).toMatchObject({ status: "not_eligible" });
    expect(await draft(AMNA, "nobody_here")).toMatchObject({ status: "not_eligible" });
  });
});

describe("recipients", () => {
  it("are found only when they share a space, and a stranger looks the same as no one", async () => {
    const find = (user: string, name: string) => w.as(user, "select * from public.find_letter_recipient($1)", [name]);
    expect((await find(AMNA, "sara"))[0]).toMatchObject({ status: "ok", username: "sara" });
    expect((await find(AMNA, "amna"))[0]).toMatchObject({ status: "ok", username: "amna" }); // a letter to myself
    expect((await find(AMNA, "zain"))[0].status).toBe("not_found");
    expect((await find(AMNA, "nobody_here"))[0].status).toBe("not_found");
    expect((await find(ZAIN, "amna"))[0].status).toBe("not_found");
    await expect(w.as(null, "select * from public.find_letter_recipient('sara')")).rejects.toThrow(/permission denied/);
  });

  it("are limited in how fast they can be looked up", async () => {
    let limited = 0;
    for (let i = 0; i < 25; i++) {
      const [row] = await w.as(AMNA, "select * from public.find_letter_recipient('sara')");
      if (row.status === "rate_limited") limited++;
    }
    expect(limited).toBeGreaterThan(0);
  });
});

describe("sending", () => {
  it("makes one independent copy for the recipient, who alone can read it", async () => {
    const made = await draft(AMNA, "sara", "For Sara", "Come to the lake.");
    expect(await send(AMNA, made.id)).toBe("ok");
    expect((await inbox(SARA)).map((l) => [l.sender_username, l.subject])).toEqual([["amna", "For Sara"]]);
    expect(await inbox(AMNA)).toEqual([]);
    expect(await inbox(ZAIN)).toEqual([]);
    const letter = await opened(SARA, (await inbox(SARA))[0].id as string);
    expect(letter).toMatchObject({ sender_username: "amna", subject: "For Sara", body_text: "Come to the lake." });
    expect(letter.opened_at).not.toBeNull();
    // A third party, and the sender, cannot open the copy; nothing is exposed by id.
    const copyId = letter.id as string;
    expect(await w.as(ZAIN, "select * from public.open_received_letter($1)", [copyId])).toEqual([]);
    expect(await w.as(AMNA, "select * from public.open_received_letter($1)", [copyId])).toEqual([]);
    await expect(w.as(SARA, "select * from public.sent_letters")).rejects.toThrow(/permission denied/);
    expect(await w.call(ZAIN, "public.delete_received_letter($1)", [copyId])).toBe("not_found");
  });

  it("sends once however often it is pressed, and nothing is sent without a body or a draft", async () => {
    const made = await draft(AMNA, "sara", "Once", "Only once.");
    expect(await send(AMNA, made.id)).toBe("ok");
    expect(await send(AMNA, made.id)).toBe("already_sent");
    expect(await copies()).toHaveLength(1);
    const empty = await draft(AMNA, "sara", "Empty", "   ");
    expect(await send(AMNA, empty.id)).toBe("empty");
    expect(await send(AMNA, "00000000-0000-4000-8000-000000000099")).toBe("not_found");
    expect(await copies()).toHaveLength(1);
  });

  it("locks the original: a sent letter cannot be edited or recalled", async () => {
    const made = await draft(AMNA, "sara", "Final", "Final words.");
    await send(AMNA, made.id);
    expect(await draft(AMNA, "sara", "Rewritten", "Different.", made.id)).toMatchObject({ status: "locked" });
    expect(await originals(AMNA)).toEqual([{ subject: "Final", status: "sent" }]);
    const { rows } = await w.db.query("select recipient_username from public.letters where id = $1", [made.id]);
    expect(rows).toEqual([{ recipient_username: "sara" }]);
    expect(await copies()).toEqual([{ subject: "Final", body_text: "Final words." }]);
  });

  it("refuses an ineligible recipient, at send time as well", async () => {
    // Its own world: removing Sara would change the space the other tests use.
    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_letter(null, 'sara', 'Later', 'Words.')"))[0];
      await world.call(AMNA, "public.remove_member($1, 'sara')", [world.space]);
      expect(await world.call(AMNA, "public.send_letter($1)", [made.id])).toBe("not_eligible");
      expect((await world.db.query("select 1 from public.sent_letters")).rows).toEqual([]);
      expect((await world.as(AMNA, "select * from public.save_letter(null, 'sara', 'Again', 'Words.')"))[0].status).toBe("not_eligible");
    } finally {
      await world.db.close();
    }
  }, 120000);

  it("can be addressed to yourself", async () => {
    const note = await draft(AMNA, "amna", "To future me", "Remember this day.");
    expect(await send(AMNA, note.id)).toBe("ok");
    expect((await inbox(AMNA)).map((l) => [l.sender_username, l.subject])).toEqual([["amna", "To future me"]]);
  });

  it("is limited in how many can be sent in an hour", async () => {
    const results: string[] = [];
    for (let i = 0; i < 22; i++) {
      const made = await draft(AMNA, "sara", `Letter ${i}`, "Words.");
      results.push(await send(AMNA, made.id));
    }
    expect(results.filter((r) => r === "ok")).toHaveLength(20);
    expect(results.filter((r) => r === "rate_limited")).toHaveLength(2);
  });

  it("has no link between the copy and the original", async () => {
    const { rows } = await w.db.query(
      "select column_name from information_schema.columns where table_name = 'sent_letters' and column_name in ('letter_id', 'original_id', 'source_id')",
    );
    expect(rows).toEqual([]);
    const fks = await w.db.query(
      "select 1 from pg_constraint where contype = 'f' and ((conrelid = 'public.sent_letters'::regclass and confrelid = 'public.letters'::regclass) or (conrelid = 'public.letters'::regclass and confrelid = 'public.sent_letters'::regclass))",
    );
    expect(fks.rows).toEqual([]);
  });
});

describe("deleting", () => {
  it("the original leaves the recipient's copy unchanged, and the copy leaves the original", async () => {
    const a = await draft(AMNA, "sara", "One", "First.");
    const b = await draft(AMNA, "sara", "Two", "Second.");
    await send(AMNA, a.id);
    await send(AMNA, b.id);
    expect(await w.call(AMNA, "public.delete_letter($1)", [a.id])).toBe("ok");
    expect((await inbox(SARA)).map((l) => l.subject).sort()).toEqual(["One", "Two"]);
    const two = (await inbox(SARA)).find((l) => l.subject === "Two")!;
    expect(await w.call(SARA, "public.delete_received_letter($1)", [two.id])).toBe("ok");
    expect(await originals(AMNA)).toEqual([{ subject: "Two", status: "sent" }]);
    expect((await inbox(SARA)).map((l) => l.subject)).toEqual(["One"]);
  });

  it("when the sender leaves the space, the recipient keeps the copy and new sends are refused", async () => {
    const world = await bookWorld();
    try {
      const made = (await world.as(SARA, "select * from public.save_letter(null, 'amna', 'Goodbye', 'Thank you for everything.')"))[0];
      await world.call(SARA, "public.send_letter($1)", [made.id]);
      await world.call(SARA, "public.leave_space($1)", [world.space]);
      expect((await world.as(AMNA, "select subject from public.list_received_letters()")).map((l) => l.subject)).toEqual(["Goodbye"]);
      expect((await world.as(SARA, "select * from public.save_letter(null, 'amna', 'After', 'Still here?')"))[0].status).toBe("not_eligible");
    } finally {
      await world.db.close();
    }
  }, 120000);

  it("when the sender's account is deleted, the original goes and the copy stays with no identity", async () => {
    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_letter(null, 'sara', 'From a friend', 'Kept words.')"))[0];
      await world.call(AMNA, "public.send_letter($1)", [made.id]);
      const before = await world.as(SARA, "select * from public.list_received_letters()");
      expect(before[0].sender_username).toBe("amna");
      await world.db.query("delete from auth.users where id = $1", [AMNA]);
      expect((await world.db.query("select 1 from public.letters")).rows).toEqual([]);
      const after = await world.as(SARA, "select * from public.list_received_letters()");
      expect(after).toHaveLength(1);
      expect(after[0]).toMatchObject({ subject: "From a friend", sender_username: null });
      const read = (await world.as(SARA, "select * from public.open_received_letter($1)", [after[0].id]))[0];
      expect(read).toMatchObject({ body_text: "Kept words.", sender_username: null });
      expect(JSON.stringify(read)).not.toContain(AMNA);
      expect((await world.db.query("select sender_id from public.sent_letters")).rows).toEqual([{ sender_id: null }]);
    } finally {
      await world.db.close();
    }
  }, 120000);

  it("when the recipient's account is deleted, their copies go and the sender's original stays", async () => {
    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_letter(null, 'sara', 'To Sara', 'Words for Sara.')"))[0];
      await world.call(AMNA, "public.send_letter($1)", [made.id]);
      await world.db.query("delete from auth.users where id = $1", [SARA]);
      expect((await world.db.query("select 1 from public.sent_letters")).rows).toEqual([]);
      expect((await world.as(AMNA, "select subject, status, recipient_username from public.letters")).map((r) => [r.subject, r.status, r.recipient_username])).toEqual([["To Sara", "sent", "sara"]]);
    } finally {
      await world.db.close();
    }
  }, 120000);
});

describe("undo script", () => {
  it("removes everything the migration added", async () => {
    const { readFileSync } = await import("node:fs");
    await w.db.exec(readFileSync("supabase/rollback/20261203000000_letters_undo.sql", "utf8"));
    const { rows } = await w.db.query(
      "select (select count(*)::int from pg_tables where tablename in ('letters', 'sent_letters')) t, (select count(*)::int from pg_proc p where p.pronamespace::regnamespace::text in ('public','private') and (p.proname like '%letter%' or p.proname = 'can_write_to')) f",
    );
    expect(rows).toEqual([{ t: 0, f: 0 }]);
  });
});
