// Read-only backup of Dearly's Supabase data. Run: pnpm backup
// Writes to <your home folder>/Dearly-backups/<time>/ (never inside the project).
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { restoreSql } from "./backup-lib.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Missing Supabase values in .env.local");

// Only GET requests are made.
async function get(path, headers = {}) {
  const response = await fetch(`${url}${path}`, { headers: { apikey: key, ...headers } });
  if (!response.ok) throw new Error(`Read failed (${response.status}) for ${path.split("?")[0]}`);
  return { body: await response.json(), range: response.headers.get("content-range") };
}

async function table(name, order) {
  const rows = [];
  for (let from = 0; ; from += 500) {
    const { body, range } = await get(`/rest/v1/${name}?select=*&order=${order}`, {
      Range: `${from}-${from + 499}`,
      Prefer: "count=exact",
    });
    rows.push(...body);
    const total = Number(range?.split("/")[1]);
    if (rows.length >= total || body.length === 0) {
      if (rows.length !== total) throw new Error(`${name}: read ${rows.length} of ${total} rows`);
      return rows;
    }
  }
}

const users = [];
for (let page = 1; ; page++) {
  const { body } = await get(`/auth/v1/admin/users?page=${page}&per_page=100`);
  users.push(...body.users);
  if (body.users.length < 100) break;
}
const buckets = (await get("/storage/v1/bucket")).body;

const backup = {
  takenAt: new Date().toISOString(),
  // Password hashes are not available through this interface.
  accounts: users.map(({ id, email, created_at, user_metadata }) => ({ id, email, created_at, user_metadata })),
  storageBuckets: buckets.map((bucket) => bucket.name),
  tables: {
    profiles: await table("profiles", "id"),
    user_preferences: await table("user_preferences", "user_id"),
    diaries: await table("diaries", "id"),
    diary_entries: await table("diary_entries", "id"),
    shared_spaces: await table("shared_spaces", "id"),
    shared_space_members: await table("shared_space_members", "space_id,user_id"),
    invitations: await table("invitations", "id"),
  },
};

const folder = join(homedir(), "Dearly-backups", backup.takenAt.replaceAll(":", "-").slice(0, 19));
mkdirSync(folder, { recursive: true });
const data = JSON.stringify(backup, null, 2);
writeFileSync(join(folder, "data.json"), data);
writeFileSync(join(folder, "restore.sql"), restoreSql(backup));
const hash = createHash("sha256").update(data).digest("hex");
writeFileSync(join(folder, "data.sha256"), `${hash}\n`);
if (createHash("sha256").update(readFileSync(join(folder, "data.json"))).digest("hex") !== hash) {
  throw new Error("The written file does not match what was read.");
}

console.log("backup folder:", folder);
console.log("accounts:", backup.accounts.length, "| storage buckets:", backup.storageBuckets.length);
for (const [name, rows] of Object.entries(backup.tables)) console.log(`${name}: ${rows.length}`);
console.log("This folder contains personal data. Keep it private and do not share or commit it.");
