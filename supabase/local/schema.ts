/**
 * Which migrations a local database gets. "applied" is what the live project has
 * (supabase/applied-migrations.json); "proposed" adds the ones awaiting approval.
 */
import { readdirSync, readFileSync } from "node:fs";
import applied from "../applied-migrations.json";

export const SCHEMA = process.env.DEARLY_SCHEMA ?? "applied";
if (SCHEMA !== "applied" && SCHEMA !== "proposed") throw new Error(`Unknown DEARLY_SCHEMA: ${SCHEMA}`);

export const allMigrations = () => readdirSync("supabase/migrations").sort();
export const migrationFiles = () =>
  allMigrations().filter((file) => SCHEMA === "proposed" || applied.includes(file));
export const migrationSql = (file: string) => readFileSync(`supabase/migrations/${file}`, "utf8");
