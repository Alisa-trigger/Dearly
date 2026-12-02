/**
 * Understanding Cards on local Postgres (migration 20261203010000). Fictional accounts:
 * Amna and Sara share a space, Zain is a stranger.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());
beforeEach(() => w.db.exec("delete from public.understanding_cards"));

async function card(user: string, answer = "Text me first, call only if it is urgent.", kind = "communication", prompt = "How I like to be reached", id: string | null = null) {
  const rows = await w.as(user, "select * from public.save_card($1, $2, $3, $4)", [id, kind, prompt, answer]);
  return rows[0] as { status: string; id: string };
}
const shareWith = (user: string, id: string, name: string) => w.call(user, "public.share_card($1, $2, null)", [id, name]);
const shareToSpace = (user: string, id: string, space: string) => w.call(user, "public.share_card($1, null, $2)", [id, space]);
const sharedWithMe = (user: string) => w.as(user, "select * from public.list_cards_shared_with_me()");
const spaceCards = (user: string, space: string) => w.as(user, "select * from public.list_space_cards($1)", [space]);
const shares = (user: string, id: string) => w.as(user, "select * from public.list_card_shares($1)", [id]);

describe("cards", () => {
  it("are private by default: nobody but the owner sees them, by any route", async () => {
    const mine = await card(AMNA);
    expect(mine.status).toBe("ok");
    for (const user of [SARA, ZAIN]) {
      expect(await w.as(user, "select * from public.understanding_cards")).toEqual([]);
      expect(await sharedWithMe(user)).toEqual([]);
      expect(await spaceCards(user, w.space)).toEqual([]);
    }
    expect(await spaceCards(AMNA, w.space)).toEqual([]);
    await expect(w.as(null, "select * from public.understanding_cards")).rejects.toThrow(/permission denied/);
    for (const sql of ["insert into public.understanding_cards (owner_id, kind, prompt, answer) values ('" + AMNA + "', 'other', 'x', 'y')", "update public.understanding_cards set answer = 'x'", "delete from public.understanding_cards", "insert into public.understanding_shares (card_id, recipient_id) select id, owner_id from public.understanding_cards"]) {
      await expect(w.as(SARA, sql)).rejects.toThrow(/permission denied/);
    }
  });

  it("can be created, changed and deleted by their owner only, with the words kept", async () => {
    const made = await card(AMNA);
    expect(await card(AMNA, "Changed words.", "appreciation", "What makes me feel appreciated", made.id)).toMatchObject({ status: "ok", id: made.id });
    expect((await w.as(AMNA, "select kind, prompt, answer from public.understanding_cards"))[0]).toEqual({ kind: "appreciation", prompt: "What makes me feel appreciated", answer: "Changed words." });
    for (const user of [SARA, ZAIN]) {
      expect(await card(user, "hacked", "other", "x", made.id)).toMatchObject({ status: "not_found" });
      expect(await w.call(user, "public.delete_card($1)", [made.id])).toBe("not_found");
    }
    expect(await w.call(AMNA, "public.delete_card($1)", [made.id])).toBe("ok");
  });

  it("refuse bad input", async () => {
    for (const [answer, kind, prompt] of [["", "other", "p"], ["a", "mood", "p"], ["a", "other", ""], ["x".repeat(2001), "other", "p"], ["a", "other", "x".repeat(201)]] as [string, string, string][]) {
      expect(await card(AMNA, answer, kind, prompt)).toMatchObject({ status: "invalid" });
    }
  });
});

describe("sharing with a person", () => {
  it("shows the card to that person only, with the owner's username and never their id", async () => {
    const mine = await card(AMNA);
    expect(await shareWith(AMNA, mine.id, "sara")).toBe("ok");
    expect(await shareWith(AMNA, mine.id, "sara")).toBe("ok"); // sharing twice changes nothing
    expect((await shares(AMNA, mine.id)).map((s) => s.with_person)).toEqual(["sara"]);
    const seen = await sharedWithMe(SARA);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ owner_username: "amna", kind: "communication", answer: "Text me first, call only if it is urgent.", via_space: null });
    expect(JSON.stringify(seen)).not.toContain(AMNA);
    expect(await sharedWithMe(ZAIN)).toEqual([]);
    expect(await sharedWithMe(AMNA)).toEqual([]);
    // Other people cannot see who it is shared with.
    expect(await shares(SARA, mine.id)).toEqual([]);
    expect(await shares(ZAIN, mine.id)).toEqual([]);
  });

  it("is refused for strangers, yourself, missing people and other people's cards", async () => {
    const mine = await card(AMNA);
    expect(await shareWith(AMNA, mine.id, "zain")).toBe("not_eligible");
    expect(await shareWith(AMNA, mine.id, "amna")).toBe("not_eligible");
    expect(await shareWith(AMNA, mine.id, "nobody_here")).toBe("not_eligible");
    expect(await shareWith(SARA, mine.id, "amna")).toBe("not_found");
    expect(await shareWith(ZAIN, mine.id, "sara")).toBe("not_found");
    expect(await w.call(AMNA, "public.share_card($1, null, null)", [mine.id])).toBe("invalid");
    expect(await w.call(AMNA, "public.share_card($1, 'sara', $2)", [mine.id, w.space])).toBe("invalid");
    expect(await sharedWithMe(SARA)).toEqual([]);
  });

  it("ends at once when revoked, and only the owner can revoke", async () => {
    const mine = await card(AMNA);
    await shareWith(AMNA, mine.id, "sara");
    const share = (await shares(AMNA, mine.id))[0].share_id as string;
    expect(await w.call(SARA, "public.revoke_share($1)", [share])).toBe("not_found");
    expect(await w.call(ZAIN, "public.revoke_share($1)", [share])).toBe("not_found");
    expect(await sharedWithMe(SARA)).toHaveLength(1);
    expect(await w.call(AMNA, "public.revoke_share($1)", [share])).toBe("ok");
    expect(await sharedWithMe(SARA)).toEqual([]);
    expect(await w.call(AMNA, "public.revoke_share($1)", [share])).toBe("not_found");
  });

  it("follows the owner's edits, and deleting the card ends every share", async () => {
    const mine = await card(AMNA);
    await shareWith(AMNA, mine.id, "sara");
    await card(AMNA, "Updated words.", "communication", "How I like to be reached", mine.id);
    expect((await sharedWithMe(SARA))[0].answer).toBe("Updated words.");
    await w.call(AMNA, "public.delete_card($1)", [mine.id]);
    expect(await sharedWithMe(SARA)).toEqual([]);
    expect((await w.db.query("select 1 from public.understanding_shares")).rows).toEqual([]);
  });

  it("stops once the two no longer share a space", async () => {
    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_card(null, 'other', 'p', 'a')"))[0];
      await world.call(AMNA, "public.share_card($1, 'sara', null)", [made.id]);
      expect(await world.as(SARA, "select 1 from public.list_cards_shared_with_me()")).toHaveLength(1);
      await world.call(AMNA, "public.remove_member($1, 'sara')", [world.space]);
      expect(await world.as(SARA, "select 1 from public.list_cards_shared_with_me()")).toEqual([]);
    } finally {
      await world.db.close();
    }
  }, 120000);
});

describe("sharing with a space", () => {
  it("shows the card to that space's members only, and says whose it is", async () => {
    const mine = await card(AMNA, "I need quiet after work.", "upset", "What helps when I am upset");
    expect(await shareToSpace(AMNA, mine.id, w.space)).toBe("ok");
    expect((await spaceCards(SARA, w.space)).map((c) => [c.owner_username, c.answer])).toEqual([["amna", "I need quiet after work."]]);
    expect((await spaceCards(AMNA, w.space)).map((c) => c.owner_username)).toEqual(["amna"]);
    expect(await spaceCards(ZAIN, w.space)).toEqual([]);
    expect((await sharedWithMe(SARA))[0]).toMatchObject({ owner_username: "amna", via_space: "Book" });
    expect(await sharedWithMe(ZAIN)).toEqual([]);
    expect((await shares(AMNA, mine.id))[0]).toMatchObject({ with_space: "Book", with_person: null });
  });

  it("can only be shared with a space you belong to", async () => {
    const mine = await card(ZAIN);
    expect(await shareToSpace(ZAIN, mine.id, w.space)).toBe("not_eligible");
    expect(await spaceCards(SARA, w.space)).toEqual([]);
  });

  it("follows history access, and ends when the member or the owner leaves", async () => {
    const mine = await card(AMNA);
    await shareToSpace(AMNA, mine.id, w.space);
    // Sara joined without history, so a share made before she joined is not hers to read.
    await w.db.query("update public.understanding_shares set shared_at = now() - interval '3 days'");
    expect(await spaceCards(SARA, w.space)).toEqual([]);
    expect(await sharedWithMe(SARA)).toEqual([]);
    expect(await spaceCards(AMNA, w.space)).toHaveLength(1);

    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_card(null, 'other', 'p', 'a')"))[0];
      await world.call(AMNA, "public.share_card($1, null, $2)", [made.id, world.space]);
      expect(await world.as(SARA, "select 1 from public.list_space_cards($1)", [world.space])).toHaveLength(1);
      await world.call(SARA, "public.leave_space($1)", [world.space]);
      expect(await world.as(SARA, "select 1 from public.list_space_cards($1)", [world.space])).toEqual([]);
    } finally {
      await world.db.close();
    }
  }, 120000);

  it("stops when the card is revoked from the space", async () => {
    const mine = await card(AMNA);
    await shareToSpace(AMNA, mine.id, w.space);
    const share = (await shares(AMNA, mine.id))[0].share_id as string;
    await w.call(AMNA, "public.revoke_share($1)", [share]);
    expect(await spaceCards(SARA, w.space)).toEqual([]);
  });
});

describe("accounts", () => {
  it("a deleted account takes its cards and shares with it", async () => {
    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_card(null, 'other', 'p', 'a')"))[0];
      await world.call(AMNA, "public.share_card($1, 'sara', null)", [made.id]);
      await world.db.query("delete from auth.users where id = $1", [AMNA]);
      expect((await world.db.query("select 1 from public.understanding_cards")).rows).toEqual([]);
      expect(await world.as(SARA, "select 1 from public.list_cards_shared_with_me()")).toEqual([]);
    } finally {
      await world.db.close();
    }
  }, 120000);

  it("a deleted recipient loses nothing for the owner", async () => {
    const world = await bookWorld();
    try {
      const made = (await world.as(AMNA, "select * from public.save_card(null, 'other', 'p', 'a')"))[0];
      await world.call(AMNA, "public.share_card($1, 'sara', null)", [made.id]);
      await world.db.query("delete from auth.users where id = $1", [SARA]);
      expect(await world.as(AMNA, "select 1 from public.understanding_cards")).toHaveLength(1);
      expect(await world.as(AMNA, "select 1 from public.list_card_shares($1)", [made.id])).toEqual([]);
    } finally {
      await world.db.close();
    }
  }, 120000);
});

describe("undo script", () => {
  it("removes everything the migration added", async () => {
    const { readFileSync } = await import("node:fs");
    await w.db.exec(readFileSync("supabase/rollback/20261203010000_understanding_cards_undo.sql", "utf8"));
    const { rows } = await w.db.query(
      "select (select count(*)::int from pg_tables where tablename like 'understanding%') t, (select count(*)::int from pg_proc p where p.pronamespace::regnamespace::text = 'public' and p.proname in ('save_card','delete_card','share_card','revoke_share','list_card_shares','list_cards_shared_with_me','list_space_cards')) f",
    );
    expect(rows).toEqual([{ t: 0, f: 0 }]);
  });
});
