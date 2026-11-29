# MVP plan for approval

2026-11-29, updated for decision 28. The mock-up is approved for now. **No shared-space, book or AI code exists yet.** Full requirement lists: [SCOPE.md](SCOPE.md). Screens: [mockup-desktop.png](design/mockup-desktop.png), [mockup-phone.png](design/mockup-phone.png).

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
| `memory_consents` | Shared contributions only: `user_id`, page or shared entry, `consented_version`, `status` (`active`, `needs_update`, `revoked`) | Own; members see only whether a page is remembered |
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

## 3. Agents, access and consent

Two logical agents: [AGENT_ARCHITECTURE.md](AGENT_ARCHITECTURE.md).

| | Personal AI Agent | Shared Memory Agent |
|---|---|---|
| Reads | The owner's saved diary entries, no extra step | One space's contributions that their authors added to memories, within history access |
| Never | Others' diaries | Any private diary |

Tools take no user or scope from the model. Answers cite real sources or say none was found. Inferred dates and reminders need confirmation. Editing a shared page suspends its consent; revoking deletes derived data. Deleting a diary entry removes its memories.

## 4. Demo flow

Prepared accounts **Amna** (creator), **Sara**, and **Zain** (outsider).

| # | Action | Shows |
|---|---|---|
| 1 | Amna and Sara sign in with usernames | Accounts |
| 2 | Amna writes a private entry, then asks her companion about it | Personal agent uses her own diary, with source |
| 3 | The companion suggests a date; Amna confirms | Confirmation before saving |
| 4 | Amna creates "Me and Sara", invites Sara, history off | Invitations |
| 5 | Sara accepts | Consent to join |
| 6 | Both write at once; one pauses and resumes; one reloads | Live book, nothing lost |
| 7 | Each presses "Add to memories" on their page | Shared consent |
| 8 | Sara asks the shared companion about the evening | Source-backed answer |
| 9 | Sara asks about Amna's private entry | Nothing found |
| 10 | Amna revokes; the question is asked again | Revocation |
| 11 | Amna removes Sara | Database and live access end |
| 12 | Zain tries the book link | Refused |

## 5. Gemini

`gemini-3.8-flash` in `us` and `gemini-embedding-001` in `us-central1` (the former is not listed for the single region `us-central1`). Both answered a test call on 2026-11-29. Credits unverified.

## 6. Build order

| Step | Work | Before it starts |
|---|---|---|
| 0 | Foundation | Done |
| 1 | Spaces and invitations; fix the pre-check findings; apply migration; verify | Owner approval |
| 2 | Live delivery trial and removal gate | Step 1 |
| 3 | Open book | Step 2 |
| 4 | Memory, consent, retrieval | Model test done; credits checked |
| 5 | Personal agent and companion | Step 4 |
| 6 | Shared Memory Agent | Steps 3 and 4 |
| 7 | Dates and reminders | Step 4, scheduler |
| 8 | Voice | Storage |
| 9 | Photo and video attachments | Storage |
| 10 | Account deletion, ownership, former members | Content exists |
| 11 | Deploy with sign-up closed, rehearse, submit | Vercel, Cloud Run |
| 12 | After the buildathon | |

## 7. Schedule risk

Deadline 4 December. Steps 1 to 4, simple versions of 5 and 6, and deployment are the realistic target. Unfinished requirements are reported by ID. No unrestricted public registration without account deletion.
