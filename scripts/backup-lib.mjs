// Turns a Dearly data backup into restore SQL. No network access here.

const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;

export function literal(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean" || typeof value === "number") return String(value);
  if (Array.isArray(value)) {
    return value.length ? `array[${value.map(quote).join(", ")}]::text[]` : "'{}'::text[]";
  }
  if (typeof value === "object") return `${quote(JSON.stringify(value))}::jsonb`;
  return quote(value);
}

function insert(table, row, conflict) {
  const columns = Object.keys(row);
  const values = columns.map((column) => literal(row[column])).join(", ");
  return `insert into public.${table} (${columns.join(", ")})\n  values (${values})\n  ${conflict};`;
}

const overwrite = (key, row) =>
  `on conflict (${key}) do update set ${Object.keys(row)
    .filter((column) => column !== key)
    .map((column) => `${column} = excluded.${column}`)
    .join(", ")}`;

/**
 * Restores profile and preference values, and re-adds diary entries, spaces, memberships
 * and invitations that are missing. Existing ones are never overwritten.
 * Accounts (auth.users) must exist.
 * The database assigns each entry to its owner's diary, so diary IDs are not restored.
 */
export function restoreSql(backup) {
  const lines = [
    `-- Dearly restore, from the backup taken ${backup.takenAt}.`,
    "-- Re-adds missing rows. Run in the Supabase SQL Editor only to recover data.",
    "begin;",
  ];
  for (const row of backup.tables.profiles) lines.push(insert("profiles", row, overwrite("id", row)));
  for (const row of backup.tables.user_preferences) {
    lines.push(insert("user_preferences", row, overwrite("user_id", row)));
  }
  for (const { owner_id, title } of backup.tables.diaries) {
    lines.push(
      `insert into public.diaries (owner_id, title)\n  values (${literal(owner_id)}, ${literal(title)})\n  on conflict (owner_id) do update set title = excluded.title;`,
    );
  }
  for (const row of backup.tables.diary_entries) lines.push(insert("diary_entries", row, "on conflict (id) do nothing"));
  // Shared records are only re-added when missing, so a restore never changes
  // who currently has access. Older backups do not contain these tables.
  for (const table of ["shared_spaces", "shared_space_members", "invitations"]) {
    for (const row of backup.tables[table] ?? []) lines.push(insert(table, row, "on conflict do nothing"));
  }
  lines.push("commit;", "");
  return lines.join("\n");
}
