# Database schema

> Shared writing and memory consent: [SHARED_BOOK_AND_MEMORY.md](SHARED_BOOK_AND_MEMORY.md). Invitations and usernames: [USERNAME_INVITATIONS.md](USERNAME_INVITATIONS.md). Both await approval and take precedence on those topics.

**Implementation state: `profiles` and `user_preferences` are applied. `diaries` and `diary_entries` have a migration awaiting application. Other tables are design only. The first diary version has no rich-text `body`, pin, favourite or draft columns yet; they come in later migrations.**

## Conventions

- `id uuid primary key default gen_random_uuid()` unless stated.
- `created_at` and `updated_at timestamptz not null default now()`, with an update trigger.
- RLS enabled on every table; no policy means no access.
- Helper functions live in an unexposed `private` schema, `security definer set search_path = ''`.
- "Cascade" means deleted with its parent. `?` marks an optional column.

## Key design choices

1. **Private and shared content live in separate tables** (approved, decision 9). `diary_entries` is only ever readable by its owner. Sharing creates a fully independent `shared_entries` copy with its own permissions and lifecycle: no sync, and no edit or delete passes between them. See "Independent shared copies".
2. **Every memory has exactly one scope:** a person or a space.
3. **Derived data dies with its source,** through foreign keys and triggers.
4. **Reminders can only point at confirmed dates,** so a candidate cannot trigger one.

## People

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `profiles` | `id` PK, FK `auth.users`; `display_name text`; `avatar_path?`; `onboarded_at?`; `birthday date?` | Owner reads and updates. Space co-members see name and avatar only, through a view or function. Created by trigger | Cascade from auth user |
| `user_preferences` | `user_id` PK/FK; `timezone`; `keep_audio bool`; `show_presence bool default false`; `notification_settings jsonb`; `reminder_lead_days int` | Owner | Cascade |
| `companion_profiles` | `id`; `user_id` FK unique; `name`; `appearance jsonb`; `personality`; `communication_style`; `voice?`; `interaction_settings jsonb` | Owner | Cascade |

## Private diary

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `diaries` | `id`; `owner_id` FK; `title` | Owner | Cascade; index `owner_id` |
| `diary_entries` | `id`; `diary_id` FK; `owner_id` FK; `title?`; `body jsonb`; `body_text`; `entry_date date`; `tags text[]`; `mood?`; `is_pinned`; `is_favourite`; `status` (`draft`, `saved`) | Owner only | Cascade; indexes `(owner_id, entry_date desc)`, GIN on tags and full text |
| `entry_versions` | `id`; `entry_id` FK; `title?`; `body jsonb` | Owner only | Cascade |
| `diary_entry_media` | `id`; `entry_id` FK; `owner_id`; `kind` (`image`, `audio`); `storage_path` unique; `mime_type`; `size_bytes`; `transcript?` | Owner only | Cascade; storage object removed by cleanup job |

## Shared spaces

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `shared_spaces` | `id`; `name`; `kind?`; `created_by`; `settings jsonb` | Active members read; owner updates and deletes | |
| `shared_space_members` | PK (`space_id`, `user_id`); `role` (`owner`, `member`); `status` (`active`, `removed`, `left`) | Members read their space's list; only owner removes; anyone may leave; rows added only by the accept function | Cascade; index `user_id` |
| `invitations` | `id`; `space_id`; `invited_by`; `email`; `token_hash`; `status` (`pending`, `accepted`, `declined`, `revoked`); `expires_at` | Owner and the invited email; accept through a function that requires the secret token (email match alone is never enough) | Cascade; unique pending per space and email |
| `shared_entries` | `id`; `space_id`; `author_id`; `title?`; `body jsonb`; `body_text`; `entry_date`; `kind` (`memory`, `collaborative`). No column refers to a private entry | Active members read; an active-member author edits and deletes | Space cascade; index `(space_id, entry_date desc)` |
| `shared_entry_media` | `id`; `shared_entry_id` FK; `uploaded_by`; `kind`; `storage_path` unique; `mime_type`; `size_bytes`; `transcript?` | Same as the shared entry | Cascade; its own storage object |
| `shared_entry_provenance` | `shared_entry_id` PK/FK; `shared_by`; `source_entry_id uuid` (**no foreign key**); `shared_at`; `copied_fields text[]` | Only `shared_by`. Never other members or agents. Grants nothing | Cascade from the shared entry only |
| `shared_entry_contributions` | `id`; `shared_entry_id`; `author_id`; `body jsonb` | Members read; author edits own | Cascade |
| `shared_entry_reactions` | `id`; `shared_entry_id`; `author_id`; `reaction?`; `comment?` | Members read; author edits own | Cascade |
| `shared_prompts` | `id`; `space_id?` (null means personal catalogue); `text`; `cadence` (`daily`, `weekly`, `monthly`, `once`) | Members; catalogue readable by all signed in | Cascade |
| `prompt_responses` | `id`; `prompt_id`; `user_id`; `space_id?`; `body`; `visibility` (`private`, `shared`) | Author; members only when shared | Cascade |

## Independent shared copies

- Sharing is an explicit, confirmed user action. No agent tool can do it.
- Copied after confirmation: title, body, entry date, as previewed by the user.
- Never copied automatically: attachments, audio, transcripts, tags, mood, pin or favourite flags, version history, drafts, derived memories.
- An attachment the user selects is copied to a new object in `shared-media`, with location and other embedded metadata removed. The two never share a storage path.
- No foreign key, view, trigger or policy connects a shared copy to its original.
- Deleting the original leaves the copy. Editing or deleting either leaves the other unchanged.
- The same entry may be shared again; that makes another independent copy.
- Each side has its own memories, embeddings and date candidates.
- Deleting a shared space deletes its copies, never the originals.

## Deletion rules (decisions 10 and 11)

See [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md). These override the "Cascade" notes where they concern shared content.

- `author_id`, `uploaded_by`, `created_by`, `confirmed_by` and `sent_letters.sender_id` are **nullable, `on delete set null`**. Deleting an auth user never cascades into shared content; the deletion workflow removes it only when chosen.
- `shared_entries.removed_at?`: a placeholder whose content is erased but whose others' contributions remain.
- `shared_space_members.space_name_at_exit?`: shown to former members.
- `shared_spaces.status` (`active`, `closing`) and `closes_at?`; `owner_id?` may be empty only while ownership is pending.
- `space_ownership_offers`: `id`; `space_id`; `offered_to`; `offered_by?`; `status` (`pending`, `accepted`, `declined`, `expired`, `cancelled`); `expires_at`. Visible to the two parties; accepted only through a function that changes the owner atomically.
- `sent_letters` and their files survive the sender's account deletion in either choice.
- `deletion_requests`: `id`; `user_id` (no foreign key); `choice` (`delete`, `anonymise`); `status`; `step`; `completed_at?`. Server only.
- Former members delete through `delete_own_contribution()`, which checks authorship; RLS gives them no read or update access.

## Cards and letters

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `understanding_cards` | `id`; `owner_id`; `category`; `title`; `body` | Owner; recipients through shares | Cascade |
| `understanding_card_shares` | `id`; `card_id`; `user_id?` or `space_id?` (exactly one) | Owner creates and revokes; recipient reads. A direct recipient must still share an active space with the owner | Cascade; unique per target |
| `letters` | `id`; `owner_id`; `title?`; `body`; `status` (`draft`, `final`) | Owner only. The private original | Cascade |
| `letter_media` | `id`; `letter_id`; `storage_path` unique; `mime_type`; `size_bytes` | Owner only | Cascade |
| `sent_letters` | `id`; `sender_id?`; `recipient_id`; `title?`; `body`; `sent_at`; `read_at?`; `request_key` unique | Independent copy. Recipient reads and deletes; sender reads. Created only by an explicit send function | Recipient cascade; sender set null |
| `sent_letter_media` | `id`; `sent_letter_id`; `storage_path` unique; `mime_type`; `size_bytes` | Follows the sent letter | Cascade |
| `sent_letter_provenance` | `sent_letter_id` PK/FK; `sent_by`; `source_letter_id uuid` (**no foreign key**) | Sender only | Cascade from the sent copy only |
| `letter_versions` | `id`; `letter_id`; `body`; `origin` (`user`, `ai_suggestion`) | Owner only | Cascade |

## Memory

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `memories` | `id`; `owner_id?` or `space_id?` (exactly one); `summary`; `people text[]`; `places text[]`; `topics text[]`; `event?`; `occurred_on?`; `edited_by_user bool` | Scope owner or active members | Deleted when its last source goes |
| `memory_sources` | `id`; `memory_id`; `diary_entry_id?` or `shared_entry_id?` (exactly one); `excerpt` | Follows the memory. A trigger requires source and memory scopes to match | Cascade both ways |
| `memory_embeddings` | `id`; `memory_id`; `embedding vector(768)`; `model` | Follows the memory | Cascade; HNSW cosine index |

Editing a source's text deletes its derived memories, then extraction runs again. The dimension 768 is provisional until checked against the model.

Search runs through `match_memories()`, a `security invoker` function, so the caller's RLS applies.

## Dates and notifications

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `date_candidates` | `id`; `owner_id?` or `space_id?`; `memory_id`; `label`; `kind`; `date`; `status` (`pending`, `confirmed`, `rejected`) | Scope | Cascade from memory |
| `important_dates` | `id`; `owner_id?` or `space_id?`; `label`; `kind`; `date`; `recurs`; `source_memory_id?`; `confirmed_by` | Scope | Source set null; index `date` |
| `reminders` | `id`; `user_id`; `important_date_id` not null; `remind_at`; `status` | Own | Cascade; index `(status, remind_at)` |
| `notifications` | `id`; `user_id`; `type`; `payload jsonb` (references only, no private text); `read_at?` | Recipient reads and marks; server creates | Cascade; index `(user_id, created_at desc)` |

## Agents and audit

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `agent_conversations` | `id`; `user_id`; `title?` | Own | Cascade |
| `agent_messages` | `id`; `conversation_id`; `role`; `content`; `source_memory_ids uuid[]` | Own | Cascade. Messages citing a deleted memory are redacted |
| `agent_runs` | `id`; `user_id`; `agent`; `task`; `status`; `model`; `duration_ms`; `error_code?` | Own read; server writes. No diary text | Cascade |
| `audit_logs` | `id`; `actor_id?`; `action`; `target_type`; `target_id`; `metadata jsonb` | No client access | Actor set null |

## Storage

Private buckets `diary-media`, `shared-media`, `letter-media`, `sent-letter-media`, `avatars`. Paths: `{user_id}/{entry_id}/{file}` and `{space_id}/{entry_id}/{file}`. Storage policies check ownership or active membership; reads use short-lived signed URLs. Buckets enforce size and MIME limits.

## Decision 28

`memory_consents` covers shared contributions only. Private entries are indexed for their owner. No job deletes shared content automatically.
