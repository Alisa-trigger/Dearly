# Username invitations

**Status: rules approved (decision 26); migration revised after security review ([audit/MIGRATION_REVIEW.md](audit/MIGRATION_REVIEW.md)), not applied.**

## Fit with shared spaces

An invitation is the only way into a shared space. A space has books; a book has spreads and pages. Because every read and write policy checks for an **active membership**, an invitee sees nothing until acceptance creates that membership.

```
find @username -> send invitation -> pending -> accept  -> member -> books and pages
                                             -> decline / revoke / expire -> nothing
```

This replaces the earlier email-and-secret-link design. It is safer here: the invitation targets an account ID, so it does not depend on email addresses, which are not verified in this version. Link invitations for people without accounts move to the later roadmap.

## Database changes

| Change | Detail |
|---|---|
| `profiles.username` | Unique, lower case, `^[a-z][a-z0-9_]{2,19}$`, reserved words refused. Nullable until chosen |
| `invitations` | `id`, `space_id`, `inviter_id`, `invitee_id`, `status` (`pending`, `accepted`, `declined`, `revoked`), `expires_at`, `responded_at?`. "Expired" is a pending row past `expires_at` |
| Constraints | `inviter_id <> invitee_id`; one pending invitation per space and invitee (partial unique index) |

New accounts choose a username at registration. Existing accounts are asked once at next sign-in.

## Database functions and RLS

Profiles stay readable only by their owner. Everything else goes through narrow functions.

| Function | Checks | Returns |
|---|---|---|
| `set_username(name)` | Caller, format, uniqueness | Success or "taken" |
| `find_user(username)` | Creator of an active space, **exact match only**, 10 a minute and 50 a day | Username, display name, avatar. Never email, ID of anything private, or activity |
| `send_invitation(space, username, include_history)` | Caller is the creator; space active; not self; not already a member; no pending duplicate | Invitation ID |
| `respond_invitation(id, accept)` | Caller is the invitee; pending; not expired; space active. Membership and status change in one transaction | New status |
| `revoke_invitation(id)` | Caller may invite for that space; pending | New status |
| `list_my_invitations()` | Caller | Sent and received, with space name and the other person's username |

`invitations` RLS: select only for the invitee, the inviter and the space owner. No direct insert, update or delete for any client.

## Server actions and screens

Actions: `chooseUsername`, `findUser`, `sendInvitation`, `respondToInvitation`, `revokeInvitation`, `listInvitations`, each validating input and calling the function as the signed-in user.

Screens: username step in registration; People (search, send, sent list with status, received list); pending invitation on Home. See screens 2 and 5 of [the mock-up](design/redesign-mockup.html).

## Approved decisions (decision 26)

- Only the space creator invites in this version; member invitation settings come later.
- The creator chooses, before sending, whether the invitee may read earlier pages. **Default: no.** Stored as `invitations.include_history`, applied to the membership on acceptance (`history_from`).
- Exact-username search, seven-day expiry, unique usernames, no username changes.
- Acceptance is a separate act from sending.

History rule: [MVP_PLAN.md](MVP_PLAN.md) section 2.

## Tests

| ID | Check |
|---|---|
| INV-T1 | Duplicate (including different case) or invalid usernames are refused |
| INV-T2 | Search returns only the allowed fields, only on exact match, and nothing from the diary |
| INV-T3 | Signed-out callers cannot search or invite |
| INV-T4 | Self-invitation, duplicate pending invitation and inviting a member are refused, also when sent simultaneously |
| INV-T5 | A non-member, or a member without permission, cannot invite |
| INV-T6 | Before acceptance the invitee can read no space, book, page or media |
| INV-T7 | Only the invitee can accept or decline |
| INV-T8 | Accepting creates exactly one membership, also when repeated |
| INV-T9 | Declined, revoked, expired and already accepted invitations cannot be accepted |
| INV-T10 | Third parties cannot read an invitation |
| INV-T11 | Direct table writes are refused |
| INV-T12 | Removed members need a new invitation |

## History access tests

| ID | Check |
|---|---|
| HIS-T1 | History defaults to off |
| HIS-T2 | Without it, the member cannot read earlier spreads, pages, revisions, updates or files, even by ID |
| HIS-T3 | With it, they can |
| HIS-T4 | Only the creator sets it; the invitee cannot change it |
| HIS-T5 | Both participants see revisions of spreads they can access |
| HIS-T6 | Memory search never returns anything from a page the member cannot read |
