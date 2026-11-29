# MVP plan for approval

2026-11-29. The mock-up is approved for now. **No shared-space, book or AI code exists yet.** Full requirement lists: [SCOPE.md](SCOPE.md). Screens: [mockup-desktop.png](design/mockup-desktop.png), [mockup-phone.png](design/mockup-phone.png).

## 1. Database schema (revised)

Already applied and tested: `profiles`, `user_preferences`, `diaries`, `diary_entries`. All tables below are new, have RLS, and are written through checked functions unless stated.

| Table | Key columns | Who can read |
|---|---|---|
| `profiles` (add) | `username` unique, set once | Owner; others only via `find_user` |
| `shared_spaces` | `name`, `owner_id`, `status` | Active members |
| `shared_space_members` | `space_id`, `user_id`, `role`, `status`, `joined_at`, `history_from?` | Active members |
| `invitations` | `space_id`, `inviter_id`, `invitee_id`, **`include_history` default false**, `status`, `expires_at` (7 days) | Inviter and invitee |
| `books` | `space_id`, `title` | Active members |
| `book_spreads` | `book_id`, `space_id`, `spread_date` | Members **with access to the spread** |
| `book_pages` | `spread_id`, `author_id?`, `body_text`, `yjs_state`, `version`, `paused`, `edited_at?`, `removed_at?` | Same |
| `page_updates` | `page_id`, `seq`, `update` | Same |
| `page_revisions` | `page_id`, `author_id?`, `body_text`, `created_at` | **Same (both participants)** |
| `page_drafts` | `page_id`, `author_id`, `yjs_state` | Author only |
| `page_presence` | `page_id`, `user_id`, `typing`, `last_seen` | Members with access |
| `memory_consents` | `user_id`, entry **or** page, `consented_version`, `status` (`active`, `needs_update`, `revoked`) | Own; members see only whether a page is remembered |
| `memories` | `owner_id` **or** `space_id`, `summary`, `people`, `places`, `occurred_on` | See section 3 |
| `memory_sources` | `memory_id`, exactly one entry or page, `excerpt` | Follows memory |
| `memory_embeddings` | `memory_id`, `embedding`, `model` | Follows memory |
| `agent_runs`, `audit_logs` | No page or diary text | Own runs; audit has no client access |
| `deletion_requests`, `space_ownership_offers` | See deletion rules | Parties only |

## 2. Invitation permissions

| Action | Who |
|---|---|
| Find a user | Any signed-in user, exact username only |
| Invite, revoke | **Space creator only** (member invitations later) |
| Choose history access | Creator, before sending. **Default: none** |
| Accept, decline | The invitee only. Sending never creates membership |
| Remove a member | Creator |

**History rule.** On acceptance, `history_from` is empty if history was included, otherwise the acceptance time. A member can read a spread only if they are active and either `history_from` is empty or the spread was created at or after it. The same rule covers its pages, revisions, live updates, files and **memories**. Without it, an excluded page could leak through AI search.

- The creator sees everything. Removal ends all access; a later re-invitation asks the history question again.
- Spreads created before acceptance stay hidden when history is off, even if edited afterwards.
- History access cannot be changed after joining in this version.

**Revision history is visible to both participants.** Sentences someone removed by editing stay visible there, and the editor says so. Deleting a page erases its revisions.

## 3. Memory agent

One agent must work end to end in the demo: the **Memory Agent** (ADK and Gemini, run on the server as the signed-in user).

**Adding (starts only when the author presses "Add to memories")**

1. Server checks the caller is the author and records consent for the current version.
2. Gemini (`us`) extracts summary, people, places and date as structured output.
3. Output is validated; an embedding is made (`us-central1`).
4. Server code saves memory, source and excerpt. The model has no write tool.

**Asking**

| Tool | Input from the model | Does |
|---|---|---|
| `search_memories` | query, date range, order (`relevance`, `oldest`, `newest`) | Searches what the caller may read |
| `open_source` | memory ID | Returns the original text and date, re-checked |

The model **cannot choose the user or the scope**; the server fixes them from the session and screen. Inside a book: that space only. Private companion: own memories and permitted shared ones. At most four tool calls per question. The agent decides what to search and may search again; code verifies every cited ID, then shows date, excerpt and link. No source means "nothing found". The question itself is also sent to Google.

**Consent enforcement**

| Layer | Rule |
|---|---|
| Before any AI call | No active consent, nothing sent |
| Edit | A page change deletes its memories and sets `needs_update`; only the author's **Update memory permission** adds it again |
| Revoke | Memories and embeddings deleted in the same transaction; cached answers redacted |
| Search | RLS: own memory, or every source readable by this member; consent active and version matching |
| Answer | Cited sources re-read as the user before display |
| Drafts and paused text | Never indexed |

## 4. Demo flow

Two browser profiles: **Amna** (creator) and **Sara**; a third account, **Zain**, as outsider. All real accounts and real calls.

| # | Action | Shows |
|---|---|---|
| 1 | Amna and Sara register with usernames | Accounts |
| 2 | Amna writes a private entry containing a secret | Private diary |
| 3 | Amna creates "Me and Sara", searches Sara's username, leaves history off, sends | Invitations |
| 4 | Sara sees the pending invitation and accepts | Consent to join |
| 5 | Amna starts a spread; both type at once | Live open book |
| 6 | Amna pauses; Sara sees "paused"; Amna resumes | Safe drafts |
| 7 | Sara reloads | Nothing lost |
| 8 | Each presses Add to memories on their page | Consent |
| 9 | Sara asks "When did we go to Monal?" | Agent answer with date, excerpt, link |
| 10 | Sara asks about Amna's secret | Nothing found |
| 11 | Amna edits her page, asks again, then updates and later removes permission | Consent is enforced and reversible |
| 12 | Amna removes Sara while Sara's book is open | Live and database access end |
| 13 | Zain tries the book link | Refused |

## 5. Gemini

Google's documentation lists `gemini-3.8-flash` in the **`us` multi-region**, and does not list it for the single region `us-central1`. Proposed: generation in `us`, embeddings in `us-central1`. **Both are unconfirmed until a test call succeeds and billing is confirmed.**

## 6. Build order and prerequisites

| Step | Work | Before it starts |
|---|---|---|
| 0 | Foundation | **Done:** permissions 13/13, app flows 10/10 |
| 1 | Redesign shell, usernames, spaces, invitations | Your approval. I write the migration, test it locally and show it; you apply it |
| 2 | Live delivery trial and removal gate test | One migration and one Realtime setting, explained first |
| 3 | Open book | Step 2 passes |
| 4 | Memory agent | Billing confirmed; Google login checked; test call approved |
| 5 | Photos | Storage migration |
| 6 | Simple companion | |
| 7 | Account deletion, ownership and former-member workflows | |
| 8 | Deploy and rehearse | Vercel and Cloud Run access |

## 7. Schedule risk

The deadline is 4 December. Keeping account deletion essential adds ownership consent, closure and former-member deletion: about 30 test cases on top of the demo. If time runs short, steps 1 to 4 come first and unfinished privacy workflows will be reported as unfinished. The app should not be opened to real users before step 7 is done.
