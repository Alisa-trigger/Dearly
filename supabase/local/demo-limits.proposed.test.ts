/** "Try Dearly AI" usage limits (migration 20261208000000) on local Postgres. Fictional accounts. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());
beforeEach(() => w.db.exec("delete from public.demo_usage"));

const claim = (user: string) => w.call(user, "public.claim_demo_question()", []);
const seed = (user: string, count: number, ago: string) =>
  w.db.query("insert into public.demo_usage (user_id, asked_at) select $1, now() - $2::interval from generate_series(1, $3)", [user, ago, count]);

describe("demo question limits", () => {
  it("allows six a minute per account, without affecting another account", async () => {
    for (let i = 0; i < 6; i++) expect(await claim(AMNA)).toBe("ok");
    expect(await claim(AMNA)).toBe("user_minute");
    expect(await claim(SARA)).toBe("ok");
  });
  it("allows thirty a day per account, and forgets older ones", async () => {
    await seed(AMNA, 30, "2 hours");
    expect(await claim(AMNA)).toBe("user_day");
    await w.db.exec("delete from public.demo_usage");
    await seed(AMNA, 30, "25 hours");
    expect(await claim(AMNA)).toBe("ok");
  });
  it("caps everyone together, per minute and per day", async () => {
    await seed(SARA, 10, "5 seconds");
    expect(await claim(ZAIN)).toBe("busy");
    await w.db.exec("delete from public.demo_usage");
    await seed(SARA, 400, "3 hours");
    expect(await claim(ZAIN)).toBe("day_full");
  });
  it("does not count a refused question", async () => {
    await seed(AMNA, 30, "2 hours");
    await claim(AMNA);
    expect((await w.db.query("select count(*)::int n from public.demo_usage")).rows[0]).toEqual({ n: 30 });
  });
  it("cannot be read, reset or filled by a person directly", async () => {
    await claim(AMNA);
    await expect(w.as(AMNA, "select * from public.demo_usage")).rejects.toThrow();
    await expect(w.as(AMNA, "delete from public.demo_usage")).rejects.toThrow();
    await expect(w.as(SARA, "insert into public.demo_usage (user_id) values ($1)", [AMNA])).rejects.toThrow();
  });
});
