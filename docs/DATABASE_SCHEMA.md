# Database schema

**Implementation state: design only. No migrations exist yet.**

## Conventions

- `id uuid primary key default gen_random_uuid()` unless stated.
- `created_at` and `updated_at timestamptz not null default now()`, with an update trigger.
- RLS enabled on every table; no policy means no access.
- Helper functions live in an unexposed `private` schema, `security definer set search_path = ''`.
- "Cascade" means deleted with its parent. `?` marks an optional column.

## Key design choices

1. **Private and shared content live in separate tables.** `diary_entries` is only ever readable by its owner. Sharing an entry creates a `shared_entries` copy with a link back. No membership rule can expose a private row.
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
| `diary_entry_media` | `id`; `entry_id` FK? ; `shared_entry_id` FK? (exactly one); `owner_id`; `kind` (`image`, `audio`); `storage_path` unique; `mime_type`; `size_bytes`; `transcript?` | Same as the parent entry | Cascade; storage object removed by cleanup job |

## Shared spaces

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `shared_spaces` | `id`; `name`; `kind?`; `created_by`; `settings jsonb` | Active members read; owner updates and deletes | |
| `shared_space_members` | PK (`space_id`, `user_id`); `role` (`owner`, `member`); `status` (`active`, `removed`, `left`) | Members read their space's list; only owner removes; anyone may leave; rows added only by the accept function | Cascade; index `user_id` |
| `invitations` | `id`; `space_id`; `invited_by`; `email`; `token_hash`; `status` (`pending`, `accepted`, `declined`, `revoked`); `expires_at` | Owner and the invited email; accept through a function that checks the verified email | Cascade; unique pending per space and email |
| `shared_entries` | `id`; `space_id`; `author_id`; `source_entry_id?`; `title?`; `body jsonb`; `body_text`; `entry_date`; `kind` (`memory`, `collaborative`) | Active members read; author edits and deletes | Space cascade; source set null; index `(space_id, entry_date desc)` |
| `shared_entry_contributions` | `id`; `shared_entry_id`; `author_id`; `body jsonb` | Members read; author edits own | Cascade |
| `shared_entry_reactions` | `id`; `shared_entry_id`; `author_id`; `reaction?`; `comment?` | Members read; author edits own | Cascade |
| `shared_prompts` | `id`; `space_id?` (null means personal catalogue); `text`; `cadence` (`daily`, `weekly`, `monthly`, `once`) | Members; catalogue readable by all signed in | Cascade |
| `prompt_responses` | `id`; `prompt_id`; `user_id`; `space_id?`; `body`; `visibility` (`private`, `shared`) | Author; members only when shared | Cascade |

## Cards and letters

| Table | Columns | Access | Deletion and indexes |
|---|---|---|---|
| `understanding_cards` | `id`; `owner_id`; `category`; `title`; `body` | Owner; recipients through shares | Cascade |
| `understanding_card_shares` | `id`; `card_id`; `user_id?` or `space_id?` (exactly one) | Owner creates and revokes; recipient reads. A direct recipient must still share an active space with the owner | Cascade; unique per target |
| `letters` | `id`; `owner_id`; `title?`; `body`; `status` (`draft`, `final`, `shared`); `recipient_id?`; `shared_at?` | Owner; recipient only when `status = 'shared'`. Sharing is an explicit function, never an agent tool | Cascade |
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

Private buckets `diary-media`, `shared-media`, `avatars`. Paths: `{user_id}/{entry_id}/{file}` and `{space_id}/{entry_id}/{file}`. Storage policies check ownership or active membership; reads use short-lived signed URLs. Buckets enforce size and MIME limits.
