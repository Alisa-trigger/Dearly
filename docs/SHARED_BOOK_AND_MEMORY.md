# Shared open book and memory intelligence

**Status (2026-11-29): direction and decision 26 approved. Nothing here is built.** Schema, invitation permissions, agent and demo: [MVP_PLAN.md](MVP_PLAN.md).

Privacy decisions 9 to 19 (independent copies, deletion, ownership, letters) remain unchanged. This document governs shared writing.

## 1. Three experiences

| Experience | Meaning |
|---|---|
| **My Diary** | Private journal: text, photos, video, voice, chronology, search, companion |
| **Our Diary** | A live open book with two facing pages. Not a chat, not a post list |
| **Our Memories** | Long-term recall over what the person or a space chose to add, with evidence |

Reused from today's repository: Next.js app, Supabase Auth, profiles, private diary, permission-test approach.

## 2. Approved behaviour

| Topic | Rule |
|---|---|
| Authorship | Each person writes only their own page, enforced by the database |
| Spreads | Created manually at any time. The app may suggest "Start today's page"; it never creates empty spreads by itself |
| Past pages | Editable by their author, marked "edited", with revision history |
| Pause | A writer can pause live sharing. Their writing is saved privately; both people see the paused state |
| AI consent | AI reads an entry or page only after "Add to memories"; reversible |
| Removal | A removed member loses database **and** live access |

Approved details: pause affects only the writer's own page and both see the state; both participants see history and revisions of spreads they may access; editing a remembered page removes it from retrieval until the author updates its memory permission. Still proposed: a page counts as "edited" once it changes after a newer spread exists.

## 3. Database structure

Where a table says "Active members", history access also applies (MVP_PLAN section 2).

All tables: UUID keys, `created_at`, `updated_at`, RLS on.

| Table | Columns | Who reads | Who writes |
|---|---|---|---|
| `shared_spaces` | `name`, `owner_id?`, `status` | Active members | Owner |
| `shared_space_members` | `space_id`, `user_id`, `role`, `status` | Active members | Functions only |
| `invitations` | `space_id`, `email`, `token_hash`, `status`, `expires_at` | Owner; invitee holding the secret link | Functions only |
| `books` | `space_id`, `title` | Active members | Members create; owner removes |
| `book_spreads` | `book_id`, `space_id`, `spread_date`, `title?`, `position` | Active members | `create_spread()` |
| `book_pages` | `spread_id`, `space_id`, `author_id?`, `body_text`, `yjs_state`, `through_seq`, `version`, `paused`, `edited_at?`, `removed_at?`; unique (spread, author) | Active members | Author, through functions |
| `page_updates` | `page_id`, `space_id`, `author_id`, `seq`, `update bytea` | Active members | Author, `append_page_update()` |
| `page_drafts` | `page_id`, `author_id`, `yjs_state` | **Author only** | Author |
| `page_revisions` | `page_id`, `author_id`, `body_text`, `yjs_state` | Members with access to the spread | Function |
| `page_presence` | `page_id`, `space_id`, `user_id`, `typing`, `last_seen` | Active members | Own row |
| `book_page_media` | `page_id`, `uploaded_by?`, `kind`, `storage_path?`, `caption?`, `transcript?` | Active members | Uploader |
| `memory_consents` | `user_id`, source (entry, page or media), `granted_at`, `revoked_at?` | Own | `add_to_memories()`, `remove_from_memories()` |
| `memories` | `owner_id` **or** `space_id`, `summary`, people, places, topics, `occurred_on?` | Scope | Server |
| `memory_sources` | `memory_id`, exactly one source, `excerpt` | Follows memory | Server |
| `memory_embeddings` | `memory_id`, `embedding vector(768)`, `model` | Follows memory | Server |

`shared_entries` stays for explicit copies from private diaries. Author columns are nullable so account deletion can anonymise. The database does not limit a spread to two people; the screen is designed for two.

## 4. Writing together

Each page is one Yjs document (a CRDT: changes can arrive in any order, even twice, and give the same text).

**Durable first, then live:**

1. Typing is batched about every 300 ms and sent to `append_page_update()`.
2. The database checks the author and stores it.
3. Only stored rows are delivered to the other person (Supabase Postgres Changes).
4. The author's browser periodically folds updates into `book_pages.yjs_state` and removes the folded rows, in one transaction.
5. Opening or reconnecting loads the saved state plus remaining updates.

| Situation | Behaviour |
|---|---|
| "Saved" label | Shown only after the database confirms |
| Refresh or crash | Unconfirmed typing is kept in the browser (IndexedDB) and resent |
| Offline | Keeps writing; merges on reconnect |
| Same author on two devices | Yjs merges both |
| Pause | Text goes to `page_drafts`; the database refuses live updates while paused. Resume publishes the draft in one step |
| Presence and typing | Rows in `page_presence`, only inside an open shared book |

Limit to state honestly: text typed while offline exists only in that browser until it reconnects. Clearing browser data or private browsing can lose it.

## 5. Security

| Rule | Enforcement |
|---|---|
| Own page only | RLS and functions compare `author_id` with the signed-in user; no direct table writes |
| Members only | Every read policy requires `status = 'active'` at the time of the query |
| Removal | `remove_member()` changes status in one transaction: reads, writes, files and history stop at once |
| Live access after removal | See below |
| Private diary | Separate tables; no path into book or space memory |
| Deletion | Removing a page erases text, state, updates, drafts, revisions, media and derived memories, leaving "This contribution was removed" |
| Signed file links | Short-lived |

### Removing a member from the live channel

Documented facts: Broadcast and Presence permissions are **cached** while a connection lasts, and no server-side forced disconnect is documented. Postgres Changes is documented to authorise **every event against each subscriber**, but the documentation does not promise that removal takes effect immediately.

Design: use **no Broadcast or Presence channels**. Content and presence travel only as database rows over Postgres Changes. Delete events are not permission-checked, so clients subscribe to inserts and updates only, and rows use unguessable IDs.

**Gate test before building the book:** with a member connected, remove them, then write. They must receive nothing. If they do, use the fallback: the browser fetches new updates through the app server about once a second, where every request is checked. That is slightly slower but certain.

Text already seen cannot be recalled.

## 6. Memory consent and retrieval

- Only the author can add their entry or page. Nothing is sent to AI otherwise. Writing help on other text would be a separate, explicit request.
- Removing consent deletes the derived memories, embeddings and dates and redacts cached answers, in one transaction. Search also requires active consent.
- Data already processed by Google cannot be recalled by us; retention terms must be checked and shown to users.
- Each memory belongs to one person **or** one space. A database check requires the source to have the same scope.
- In a shared book only that space is searchable. A private companion chat may search the user's own memories and their active spaces.

Flow: code fixes the allowed scope; Gemini turns the question into dates, people, places and intent; `search_memories()` runs as the user; "first" and "last" use date order; sources are reloaded; Gemini answers only from them with IDs that code verifies; the answer shows date, excerpt and link, or says nothing was found.

## 7. Gemini models and locations

Evidence from Google's model and data residency pages (read 2026-11-29; **no live call made yet**):

| Model | Pay-as-you-go locations listed | Use |
|---|---|---|
| `gemini-3.8-flash` | `global`, `us`, `eu`. `us-central1` not listed | Text, image, audio |
| `gemini-embedding-001` | No list on its page; Google says it does not support `us`/`eu` multi-region endpoints, while `us-central1` requests are processed in the US; its example uses `us-central1` | Text embeddings |

Google states that `global` requests "may be processed in any Google Cloud location around the world", while a multi-region keeps processing inside that region.

**Proposed configuration:** generation with location **`us`**; embeddings with location **`us-central1`**. Private writing then stays in the US for processing, which `global` would not ensure. It is confirmed only after one small test call per model. Cloud Run can still be in `us-central1`.

## 8. Design direction (approved)

A keepsake: warm ivory paper, muted plum and dusty rose, elegant serif type, subtle paper texture, a real two-page spread with a centre fold. On phones, one page at a time with a page turn or switch. A static mock-up is shown for approval before the live version is built.

## 9. Implementation plan

| Step | Work | Exit check | Needs the owner |
|---|---|---|---|
| 0 | Verify foundation: authentication (done, 6/6 and 6/6) and private diary | Live diary permission tests pass | Apply the diary migration |
| 1 | Spaces, invite links, membership, removal | Two accounts share; a third cannot; removed loses access | Apply one migration |
| 2 | Live delivery trial and removal gate test | Removed member receives nothing | Apply one migration, one Realtime setting |
| 3 | Open book: design, writing, autosave, offline, pause, spreads, history | Two browsers write at once; refresh and disconnect lose nothing | Approve mock-up |
| 4 | Memory consent and finder | Correct answer with link; revoked content never returns | Billing confirmed; approve test call |
| 5 | Photos | Private upload and display | Apply one migration |
| 6 | Simplest useful companion | Chat and help using only authorised memory | |
| 7 | Deploy and rehearse | Live demo works | Vercel and Cloud Run access |

## 10. Scope

The requirements are split into **Essential (hackathon)** and **Later roadmap** at the end of [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md). None are removed.
