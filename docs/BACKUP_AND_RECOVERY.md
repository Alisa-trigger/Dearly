# Backup and recovery

Supabase's Free plan has no automatic backups. Take a backup **before every migration**.

## Take and check a backup

```bash
pnpm backup                              # read-only; prints the backup folder
pnpm backup:verify "<that folder>"       # rehearses a restore on a temporary local database
```

The folder is `<home>/Dearly-backups/<time>/`: `data.json`, `data.sha256` and `restore.sql`. It contains email addresses and diary text. Keep it private, off shared drives, and never commit it. It is not encrypted.

## Covered

Account list (ID, email, name metadata), `profiles`, `user_preferences`, `diaries`, `diary_entries`.

## Not covered

| Gap | Meaning |
|---|---|
| Password hashes | A deleted account cannot be restored by this script; it restores data for accounts that still exist |
| Schema, policies, functions | Rebuilt from `supabase/migrations` |
| Storage files | No buckets exist yet; add them when media is built |
| Spaces and invitation tables | Add them to `scripts/backup.mjs` once that migration is applied |
| `updated_at` | Shows the restore time |
| Diary IDs | The database assigns entries to the owner's diary |

A fuller backup (including password hashes) needs `pg_dump` and the database password; it is not set up.

## Restore

1. Take a fresh backup first, so the current state is also saved.
2. Open the chosen `restore.sql`, read it, and run it in the Supabase SQL Editor.

It re-adds missing entries and **overwrites profile and preference values** with the backed-up ones. Existing entries are not overwritten. It cannot tell an accidental loss from an intentional deletion, so entries you deleted on purpose after the backup **come back**.

## Undoing the spaces migration

[The undo script](../supabase/rollback/20261129020000_spaces_and_invitations_undo.sql) removes what that migration added, including any spaces and usernames created since. It is not a data backup.

## Verification record

| Date | Check | Result |
|---|---|---|
| 2026-11-29 | Backup of the live project (1 account, 1 profile, 1 preferences row, 1 diary, 0 entries) | Written and checksum matched |
| 2026-11-29 | Restore rehearsal, with and without the spaces migration, run twice | Passed |
| 2026-11-29 | Restore of lost entries with awkward made-up text (automated test) | Passed |

Not done: a restore into a real Supabase project.
