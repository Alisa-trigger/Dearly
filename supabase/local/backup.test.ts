/** The restore SQL, proven with awkward made-up data (the real diary may be empty). */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
// @ts-expect-error plain JavaScript module used by the backup scripts
import { restoreSql } from "../../scripts/backup-lib.mjs";
import { STAND_IN } from "./stand-in";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const text = "It's raining; 'quoted' text\nsecond line \\ backslash $$ دل 🌧️ '); drop table public.profiles; --";

it("restores deleted entries and profile values without overwriting surviving entries", async () => {
  const db = new PGlite();
  await db.exec(STAND_IN);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await db.query("insert into auth.users (id) values ($1)", [A]);
  await db.query("update public.profiles set display_name = 'Amna O''Neil', birthday = '2000-02-29' where id = $1", [A]);
  await db.query("update public.user_preferences set notification_settings = $1 where user_id = $2", [{ quiet: "it's on" }, A]);
  await db.query("insert into public.diary_entries (owner_id, title, body_text, tags, mood) values ($1, $2, $2, $3, null)", [A, text.slice(0, 150), ["it's", "rain"]]);
  await db.query("insert into public.diary_entries (owner_id, body_text) values ($1, 'second')", [A]);

  const read = async (table: string, order: string) =>
    (await db.query(`select to_jsonb(t) as row from public.${table} t order by ${order}`)).rows.map((r) => (r as { row: Record<string, unknown> }).row);
  const snapshot = async () => ({
    profiles: await read("profiles", "id"),
    user_preferences: await read("user_preferences", "user_id"),
    diaries: await read("diaries", "id"),
    diary_entries: await read("diary_entries", "id"),
  });
  const before = await snapshot();
  const sql = restoreSql({ takenAt: "test", tables: before });

  // Damage: one entry lost, one edited afterwards, profile changed.
  await db.exec("delete from public.diary_entries where body_text <> 'second'");
  await db.exec("update public.diary_entries set body_text = 'edited after the backup'");
  await db.exec("update public.profiles set display_name = 'Wrong'");
  await db.exec(sql);

  const after = await snapshot();
  expect(after.profiles[0].display_name).toBe("Amna O'Neil");
  expect(after.profiles[0].birthday).toBe("2000-02-29");
  expect(after.user_preferences[0].notification_settings).toEqual({ quiet: "it's on" });
  expect(after.diary_entries).toHaveLength(2);
  const restored = after.diary_entries.find((e) => e.body_text === text);
  expect(restored).toMatchObject({ tags: ["it's", "rain"], mood: null, owner_id: A });
  expect(after.diary_entries.some((e) => e.body_text === "edited after the backup")).toBe(true);
}, 60000);

it("restores lost spaces, memberships and invitations without changing surviving access", async () => {
  const db = new PGlite();
  await db.exec(STAND_IN);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await db.query("insert into auth.users (id) values ($1), ($2)", [A, B]);
  await db.query("update public.profiles set username = 'amna' where id = $1", [A]);
  await db.query("update public.profiles set username = 'sara' where id = $1", [B]);
  const space = (await db.query<{ id: string }>("insert into public.shared_spaces (name, owner_id) values ('It''s ours', $1) returning id", [A])).rows[0].id;
  await db.query("insert into public.shared_space_members (space_id, user_id, role) values ($1, $2, 'owner')", [space, A]);
  await db.query("insert into public.shared_space_members (space_id, user_id, history_from) values ($1, $2, now())", [space, B]);
  await db.query("insert into public.invitations (space_id, inviter_id, invitee_id, status, responded_at) values ($1, $2, $3, 'accepted', now())", [space, A, B]);

  const read = async (table: string, order: string) =>
    (await db.query(`select to_jsonb(t) as row from public.${table} t order by ${order}`)).rows.map((r) => (r as { row: Record<string, unknown> }).row);
  const snapshot = async () => ({
    profiles: await read("profiles", "id"),
    user_preferences: await read("user_preferences", "user_id"),
    diaries: await read("diaries", "id"),
    diary_entries: await read("diary_entries", "id"),
    shared_spaces: await read("shared_spaces", "id"),
    shared_space_members: await read("shared_space_members", "space_id, user_id"),
    invitations: await read("invitations", "id"),
  });
  const before = await snapshot();
  const sql = restoreSql({ takenAt: "test", tables: before });

  // A member removed after the backup must stay removed.
  await db.query("update public.shared_space_members set status = 'removed' where user_id = $1", [B]);
  await db.exec(sql);
  expect((await read("shared_space_members", "user_id"))[1]).toMatchObject({ status: "removed" });

  await db.exec("delete from public.shared_spaces");
  await db.exec(sql);
  const after = await snapshot();
  expect(after.shared_spaces).toMatchObject([{ id: space, name: "It's ours", owner_id: A, status: "active" }]);
  expect(after.shared_space_members).toHaveLength(2);
  expect(after.invitations).toMatchObject([{ status: "accepted", include_history: false }]);
  expect(after.profiles.map((p) => p.username)).toEqual(["amna", "sara"]);
}, 60000);
