// Rehearses restoring a backup on a temporary in-memory database. Nothing real is touched.
// Run: pnpm backup:verify <backup folder>
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { restoreSql } from "./backup-lib.mjs";

const folder = process.argv[2];
if (!folder) throw new Error("Give the backup folder.");
const data = readFileSync(join(folder, "data.json"));
const expected = readFileSync(join(folder, "data.sha256"), "utf8").trim();
if (createHash("sha256").update(data).digest("hex") !== expected) throw new Error("data.json has changed since the backup.");
const backup = JSON.parse(data);

const standIn = readFileSync("supabase/local/stand-in.ts", "utf8").match(/STAND_IN = `([\s\S]*?)`;/)[1];
let ok = true;

// Each scenario: the state of the database before the restore script runs.
for (const withSpacesMigration of [false, true]) {
  const db = new PGlite();
  await db.exec(standIn);
  for (const file of readdirSync("supabase/migrations").sort()) {
    if (!withSpacesMigration && file.includes("spaces")) continue;
    await db.exec(readFileSync(join("supabase/migrations", file), "utf8"));
  }
  for (const account of backup.accounts) await db.query("insert into auth.users (id) values ($1)", [account.id]);
  await db.exec(restoreSql(backup));
  await db.exec(restoreSql(backup)); // running it twice must be harmless

  const counts = [];
  for (const [table, rows] of Object.entries(backup.tables)) {
    const key = table === "user_preferences" ? "user_id" : table === "diaries" ? "owner_id" : "id";
    const restored = (await db.query(`select to_jsonb(t) as row from public.${table} t`)).rows.map((r) => r.row);
    let matches = restored.length === rows.length;
    for (const row of rows) {
      const found = restored.find((r) => r[key] === row[key]);
      for (const [column, value] of Object.entries(row)) {
        // Diary IDs are reassigned by the database; see backup-lib.mjs.
        // updated_at is stamped by the database whenever a row is rewritten.
        if (column === "updated_at" || column === "diary_id" || (table === "diaries" && !["owner_id", "title"].includes(column))) continue;
        const actual = found?.[column];
        const same = /_at$/.test(column) && value ? Date.parse(actual) === Date.parse(value) : JSON.stringify(actual) === JSON.stringify(value);
        if (!same) {
          matches = false;
          console.log(`  differs: ${table}.${column}`);
        }
      }
    }
    ok &&= matches;
    counts.push(`${table} ${restored.length}/${rows.length} ${matches ? "match" : "MISMATCH"}`);
  }
  console.log(`${withSpacesMigration ? "after spaces migration" : "current schema        "}: ${counts.join(", ")}`);
}
console.log(ok ? "RESTORE REHEARSAL PASSED" : "RESTORE REHEARSAL FAILED");
process.exit(ok ? 0 : 1);
