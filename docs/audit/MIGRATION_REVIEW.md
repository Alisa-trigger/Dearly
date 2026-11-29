# Security review: spaces and invitations migration

2026-11-29. File: [20261129020000_spaces_and_invitations.sql](../../supabase/migrations/20261129020000_spaces_and_invitations.sql). **Revised, not applied.** The owner reads, approves and runs it.

## Fixed in this revision

| Finding | Fix |
|---|---|
| Unlimited username testing through `set_username` | 10 attempts a day |
| A "taken" result also rolled back its own count | Count taken before the block that handles the error (same correction in `send_invitation`) |
| Simultaneous requests could pass the limit | Per-person, per-action transaction lock |
| Search open to any account, 30 a minute | Only creators of an active space; 10 a minute **and** 50 a day |
| `send_invitation` also reveals whether a name exists | Shares the 50-a-day lookup limit, plus 20 an hour |
| Space name visible after decline or removal (also after revoke or expiry) | Name shown only to current members and to an invitee with an open invitation; inviter's display name hidden likewise |
| A limited search looked like "no such user" | Returns `rate_limited`, shown as such |
| Username column protected only by omission | Explicit revoke of insert and update |
| `remove_member` compared the name unnormalised | One normalising function used everywhere (case, spaces, `@`) |
| Helper functions from earlier migrations executable by default | Revoked for all private functions except the two used by policies; triggers still run |
| Rate records would outlive a deleted account | Deleted with the account |

## Checked and unchanged

- Profiles remain readable only by their owner; diary and diary entries remain owner only; their grants exclude owner and ID columns.
- No client can write spaces, memberships or invitations directly. Membership is created only by acceptance.
- An invitee reads no space, member or content before accepting.
- Removing the creator's account leaves the space **ownerless**; nobody is promoted. Members can still read and leave; no one can invite.

## Evidence

Local tests pass, including the cases above. On the real project, the existing profile and diary tests pass (13/13). The 4 live tests for this migration, including 30 simultaneous searches that ask for a rollback, **skip until it is applied**. Concurrency cannot be tested locally.

## Remaining limits

- Limits are per account. While public sign-up is open, many accounts could still probe slowly. Closing sign-up for the demo removes this; consider CAPTCHA before a real launch.
- A person who knows an exact username sees that person's display name.
- Declined or removed people still see that they once received an invitation from a username.
- Current members can see membership rows of former members (internal IDs, not names).
- An ownerless space with no members stays stored until the account-lifecycle work handles it.
- Usernames cannot be changed; an owner cannot yet rename or delete a space.

## What it changes in your database

Adds `profiles.username` (empty); creates `shared_spaces`, `shared_space_members`, `invitations`, `private.rate_events`, functions and policies; tightens execution rights on private functions. It deletes and overwrites no data and does not touch diary tables. It runs in one transaction: all or nothing.

## To apply, only if you approve

1. Supabase > SQL Editor > New query.
2. Paste the whole file and click Run once. Expect "Success. No rows returned".
3. Say "spaces migration applied", or paste the error.

Then I run `pnpm test:rls` and the app tests. Afterwards your account is asked to choose a username.

## Pre-deployment findings: fixed 2026-11-29

| # | Finding | Change | Regression test | Fails on old SQL? |
|---|---|---|---|---|
| 1 | An empty invitation answer was accepted | `respond_invitation` returns `invalid_response` for an empty value before reading anything; declining requires explicit `false`. The app rejects any answer other than accept or decline | REG-1, answer validation test, live test | Yes: reproduced earlier |
| 2 | A space stayed `active` without an owner | Constraint: no owner means `closing`. Trigger sets `closing` when the owner is removed | REG-2, live test | Yes: reproduced earlier |
| 3 | Simultaneous username requests could report success without assigning | Success only if this call changed the row | 2 concurrency tests on real Postgres | **Yes: 8 of 8 simultaneous requests reported `ok`** |

**Ownerless space behaviour:** read-only (`closing`); members keep reading and may leave; nobody can invite or remove; pending invitations from the creator disappear with their account; nobody is made owner; nothing shared is deleted, also if the last member leaves. Any later writing feature must require `status = 'active'`. Ownership offers (OWN-01, OWN-02) are not built, so such a space cannot be reopened yet. No screen announces the state yet.

**Undo script:** updated to drop the new function (the constraint and trigger go with the table). Tested: columns and function rights return to the previous state, profile kept, migration reapplies.

**Evidence:** 59 unit and local-database tests, 4 concurrency tests, type check and lint pass. Live tests have not run; the migration is not applied.

**Status: ready for owner approval**, with the limits listed above.

Minor, unchanged: no indexes on `invitations.inviter_id` or `shared_spaces.owner_id`; functions added later to the private schema are executable by default unless revoked.

**Data backup:** taken and rehearsed 2026-11-29; see [BACKUP_AND_RECOVERY.md](../BACKUP_AND_RECOVERY.md).

**Recovery:** Supabase Free has no automatic backups. The migration is one transaction, and [the undo script](../../supabase/rollback/20261129020000_spaces_and_invitations_undo.sql) is for use only if it causes a problem: it deletes everything created by this migration.
