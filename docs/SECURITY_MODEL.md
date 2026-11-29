# Security model

> Live delivery, consent and invitations are specified in [SHARED_BOOK_AND_MEMORY.md](SHARED_BOOK_AND_MEMORY.md) and [USERNAME_INVITATIONS.md](USERNAME_INVITATIONS.md) (awaiting approval).

**Implementation state: profile RLS verified on the project. Diary RLS verified only on local Postgres until its migration is applied. Everything else here is design.**

## Layers

| Layer | Job |
|---|---|
| Supabase Auth | Who the caller is |
| Server checks | Validate input and identity on every operation |
| RLS and storage policies | Which rows and files that identity may touch |
| Agent context builder | Only authorised content reaches a model |

Client-side checks and prompt instructions are never authorisation.

## Access rules

| Data | Who can read |
|---|---|
| Private entries, versions, media, drafts, unshared letters | Owner only |
| Shared entries, media and space memories | Active members |
| Understanding Cards | Owner and explicit recipients |
| Sent letter copies | Recipient and sender; never grants access to the original |
| Agent conversations and runs | Owner |
| Audit logs | No client |

Removing a member sets their membership to `removed`; every policy requires `active`, so access ends at once.

## Independent shared copies (approved, decision 9)

| Rule | Enforcement (planned) |
|---|---|
| Members reach only the copy | Original stays under owner-only RLS; the copy holds no reference to it |
| Source attribution is private | Separate `shared_entry_provenance` table, readable by the sharer only |
| Only approved content is copied | Server copies an explicit list of fields and selected files after confirmation |
| Files are separate | New storage object per copy; metadata stripped |
| Copy RLS | Insert: author is the caller and an active member. Read: active members. Update and delete: author while an active member |
| Provenance RLS | Insert and read: caller is `shared_by` |
| Agents | Treat original and copy as separate records; shared-space tasks never read private entries or provenance |

## Deletion and letters (approved, decisions 10 to 12)

Full rules and tests: [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md).

- Account deletion: explicit choice, re-authentication, resumable audited server workflow.
- Former members: one delete-only operation on their own items; no restored access.
- Letters: independent recipient copy; originals and drafts stay owner-only. No edit or recall. The copy survives the sender leaving or deleting their account, without sender identity. Recipients limited to people sharing a space.
- Removed contributions show "This contribution was removed"; the deleted content is erased, not hidden.
- Space ownership changes only on the new owner's acceptance. Unclaimed spaces close, read-only, with member export first.

## Unverified email (development and demo only)

Email addresses are not proof of identity while Confirm email is off. Therefore invitations must require the **secret invitation token**, not just a matching email, and nothing may be granted on email match alone.

## AI access (decision 28)

A privacy notice (`/companion`) must precede an explicit enable action; the companion is off until then and no diary text is processed before it (SEC-16).

The owner's saved diary entries are sent to Google for their own companion without a per-entry step; the app must say so clearly. Shared contributions need the author's consent. Test calls so far used made-up text only.

## Secrets

- Browser: only the Supabase URL and publishable key.
- Server: the Supabase secret key bypasses RLS. Modules using it import `server-only`, verify the caller and check ownership first.
- Google: Application Default Credentials locally, a service account on Cloud Run. No key files in the repository.
- `.env*` is ignored except `.env.example`. Staged changes are scanned before each commit.

## AI safety

- Diary text and retrieved memories are passed as delimited data, never as instructions.
- Each agent has an allow-list of tools. No tool runs SQL, changes permissions, shares or sends.
- Tools take the user identity from the verified session, never from model output.
- Model output is validated against a schema. Cited memory IDs must be among those retrieved, or the answer is rejected.
- No diagnosis, profiling or guesses about another person's emotions.

## Uploads

Check type by content as well as declared MIME, enforce size limits, generate file names on the server, keep buckets private.

## Other protections

Schema validation, rate limits on auth, upload and AI routes, error messages without internals, same-origin CORS, escaped rich text (no raw HTML), security headers, and audit records for sharing, membership, deletion and export.

## User rights

Export, account deletion, editing or deleting extracted memories, removal of embeddings and cached answers, and revoking any share.

## Verification

The twelve scenarios in the testing strategy (TST-01 to TST-12) run with at least two real user identities before diary or agent features are treated as safe.

## Open risks

- A recipient may already have read or copied something before access is revoked.
- A verified token can stay valid until it expires after sign-out elsewhere; sensitive actions re-check with the auth server.
- Content sent to Gemini leaves Supabase. Users must be told this before AI processing, and data-handling terms need checking.
