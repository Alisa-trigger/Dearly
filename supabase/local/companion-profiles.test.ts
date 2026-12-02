/** A person's own companion (migration 20261207000000) on local Postgres. Fictional accounts. */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AMNA, bookWorld, SARA, ZAIN, type BookWorld } from "./book-world";

let w: BookWorld;
beforeAll(async () => {
  w = await bookWorld();
}, 120000);
afterAll(() => w.db.close());

const save = (user: string, name: string, species = "chick", config: object = { body: "round" }) =>
  w.call(user, "public.save_companion($1, $2, $3::jsonb)", [name, species, JSON.stringify(config)]);
const mine = async (user: string) => w.as(user, "select name, species, config from public.companion_profiles");

describe("Companion profiles", () => {
  it("saves one companion per person and restores it exactly", async () => {
    const config = { body: "egg", colors: { body: "#ffe27a" }, traits: { personality: "gentle" } };
    expect(await save(AMNA, "  Pip  ", "chick", config)).toBe("ok");
    expect(await mine(AMNA)).toEqual([{ name: "Pip", species: "chick", config }]);
  });
  it("changes it in place rather than adding another", async () => {
    await save(AMNA, "Pip", "chick");
    await save(AMNA, "Momo", "kitten", { body: "squish" });
    expect(await mine(AMNA)).toEqual([{ name: "Momo", species: "kitten", config: { body: "squish" } }]);
  });
  it("shows a companion to its owner alone", async () => {
    await save(AMNA, "Private pal");
    expect(await mine(SARA)).toEqual([]);
    expect(await mine(ZAIN)).toEqual([]);
    expect((await w.db.query("select count(*)::int n from public.companion_profiles")).rows[0]).toEqual({ n: 1 });
  });
  it("refuses bad names, species and configs", async () => {
    expect(await save(SARA, "   ")).toBe("invalid");
    expect(await save(SARA, "x".repeat(25))).toBe("invalid");
    expect(await save(SARA, "Ok", "Not A Species!")).toBe("invalid");
    expect(await save(SARA, "Ok", "chick", [1] as never)).toBe("invalid");
    expect(await save(SARA, "Ok", "chick", { big: "x".repeat(5000) })).toBe("invalid");
  });
  it("cannot be written directly, and signed-out callers are refused", async () => {
    await expect(w.as(SARA, "insert into public.companion_profiles (owner_id, name, species, config) values ($1, 'x', 'chick', '{}')", [SARA])).rejects.toThrow();
    await expect(w.as(AMNA, "update public.companion_profiles set name = 'Hacked'")).rejects.toThrow();
    await expect(w.db.query("select public.save_companion('x', 'chick', '{}'::jsonb)")).resolves.toBeDefined();
  });
  it("resets only the caller's own", async () => {
    await save(AMNA, "A");
    await save(SARA, "S");
    expect(await w.call(AMNA, "public.reset_companion()")).toBe("ok");
    expect(await w.call(AMNA, "public.reset_companion()")).toBe("not_found");
    expect(await mine(SARA)).toHaveLength(1);
  });
  it("is deleted with the account", async () => {
    await save(ZAIN, "Z");
    await w.call(ZAIN, "public.delete_my_account('delete')");
    expect((await w.db.query("select count(*)::int n from public.companion_profiles where owner_id = $1", [ZAIN])).rows[0]).toEqual({ n: 0 });
  });
  it("check query and undo", async () => {
    const check = readFileSync("supabase/checks/20261207000000_companion_profiles.sql", "utf8");
    expect((await w.db.query(check)).rows).toEqual([{ companion_table: true, functions: 2 }]);
    await w.db.exec(readFileSync("supabase/rollback/20261207000000_companion_profiles_undo.sql", "utf8"));
    expect((await w.db.query(check)).rows).toEqual([{ companion_table: false, functions: 0 }]);
  });
});
