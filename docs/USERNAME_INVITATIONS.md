# Username invitations

**Status: requested by the product owner on 2026-11-29; design awaiting approval. Nothing is built.**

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
| `find_user(username)` | Signed in, **exact match only**, rate limited | Username, display name, avatar. Never email, ID of anything private, or activity |
| `send_invitation(space, username)` | Caller may invite; space active; not self; not already a member; no pending duplicate | Invitation ID |
| `respond_invitation(id, accept)` | Caller is the invitee; pending; not expired; space active. Membership and status change in one transaction | New status |
| `revoke_invitation(id)` | Caller may invite for that space; pending | New status |
| `list_my_invitations()` | Caller | Sent and received, with space name and the other person's username |

`invitations` RLS: select only for the invitee, the inviter and the space owner. No direct insert, update or delete for any client.

## Server actions and screens

Actions: `chooseUsername`, `findUser`, `sendInvitation`, `respondToInvitation`, `revokeInvitation`, `listInvitations`, each validating input and calling the function as the signed-in user.

Screens: username step in registration; People (search, send, sent list with status, received list); pending invitation on Home. See screens 2 and 5 of [the mock-up](design/redesign-mockup.html).

## Decisions needed

1. **Who may invite?** Proposed: only the space owner. Anyone added can read the space, including what others already wrote.
2. Should a new member see pages written before they joined? Proposed: no, only spreads created after joining.
3. Search by exact username only? Proposed: yes, so accounts cannot be browsed.
4. Invitation lifetime: proposed 7 days.
5. Can usernames be changed? Proposed: not in this version.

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
