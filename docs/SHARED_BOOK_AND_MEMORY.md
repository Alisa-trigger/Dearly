# Shared open book and memory intelligence

**Status: PROPOSED on 2026-11-29, awaiting product owner approval. Nothing here is built.**

Where this differs from earlier documents about shared writing, this document applies once approved. Privacy decisions 9 to 19 are unchanged.

## Three experiences

| Experience | Meaning |
|---|---|
| **My Diary** | A private journal: text, photos, video, voice, chronology, search, companion |
| **Our Diary** | A live open book with two facing pages. Each person writes on their own page while both watch |
| **Our Memories** | Long-term recall over what a person, or a shared space, has saved, with evidence |

## How today's repository differs

| Area | Today | Needed |
|---|---|---|
| Shared writing | Designed as a list of shared posts and contributions; not built | Book of spreads with live facing pages |
| Live presence | Optional, low priority | Core to Our Diary |
| Spaces and people | Designed only | Prerequisite for the book |
| Media | Images and audio designed; none built | Also video |
| Memory | Sources are entries and shared entries | Also book pages and media |
| Companion | Documented only | Visible companion plus server agent |

**Reused unchanged:** Next.js app, Supabase Auth, profiles, private diary (code and migration), RLS testing approach, styling, space, invitation, ownership and deletion rules, independent copies.

`shared_entries` stays for **explicit copies** from private diaries and standalone shared memories. The book holds writing created together. Neither replaces the other.

## Data model

```
profiles
 |- diaries -> diary_entries -> diary_entry_media          private
 '- shared_space_members -> shared_spaces
       |- invitations (secret link)
       |- books -> book_spreads -> book_pages -> book_page_media
       |- shared_entries -> shared_entry_media             explicit copies
       '- memories (space scope)

memories (owner_id XOR space_id) -> memory_sources -> memory_embeddings
```

| New table | Columns | Rules |
|---|---|---|
| `books` | `id`; `space_id`; `title` | Active members read. A space may hold several |
| `book_spreads` | `id`; `book_id`; `spread_date`; `title?`; `position` | One open two-page view; the saved history |
| `book_pages` | `id`; `spread_id`; `space_id`; `author_id?` (set null); `yjs_state bytea`; `body_text`; `version int`; `removed_at?` | Unique per spread and author. Members read. **Only the author writes**, through `save_page()` |
| `book_page_media` | `id`; `page_id`; `uploaded_by?`; `kind` (`image`, `video`, `audio`, `note`); `storage_path?`; `caption?`; `transcript?` | Members read; uploader changes |

Additions to designed tables: `shared_spaces.live_epoch int`; `memory_sources` may point to a book page or a media item (exactly one source); media kinds include `video`.

Pages are not tied to "left" and "right" in the database, so more than two participants can be added later. With two, each keeps a fixed side so both see the same spread. On a phone, one page shows at a time with a switch.

## Simultaneous writing

**Rule that removes most conflicts:** each page has one author. A and B never edit the same text.

The remaining cases (one author on two devices, lost or reordered messages, offline typing) are handled by **Yjs**, a CRDT library: its updates can be applied in any order, repeatedly, and still give the same text. One Yjs document per page.

| Step | Behaviour |
|---|---|
| Open a spread | Load both pages' saved state; join their live channels; exchange state to catch up |
| Typing | Changes are batched about every 200 ms and broadcast |
| Receiving | Applied to that page's document; duplicates and reordering are harmless |
| Autosave | After a short pause, and at least every 10 s. `save_page()` checks the version; on conflict the client reloads, merges and retries, so nothing is overwritten |
| Offline | Keeps typing; stored in the browser (IndexedDB); merged and saved on reconnect; cleared on sign-out |
| Status shown | Saved, Saving, or Offline (kept on this device) |
| Presence | Who has this book open, and who is typing. Only inside the open book, with a visible notice that others see typing live |

There is no official Supabase connector for Yjs, so Dearly needs a small one of its own, tested for disconnects.

### Live channel security

- Private channels only; turn **off** "Allow public access" in Supabase Realtime settings.
- One channel per page: members may receive; **only the author may send**. A partner cannot forge your page.
- Policies go on `realtime.messages` (do not alter that table otherwise).
- Supabase caches channel permission while a connection lasts, so removal does not cut a listener off at once. Therefore the channel name includes `live_epoch`; a membership change increments it, writers move to the new channel, and rejoining is re-checked. Keep access token lifetime short.
- Saved history is protected by ordinary RLS, which applies immediately.

### Deletion

Removing a page replaces it with "This contribution was removed" and erases `yjs_state`, `body_text`, media and derived memories. Only a compacted current state is stored, never a log of every keystroke, so deleted sentences are not kept. Text already seen live cannot be unseen.

### Limits (Supabase Free)

200 connections, 100 messages per second, 2 million messages a month, 256 KB per message. Enough for a demo and a few simultaneous books.

## Memory retrieval

**Model, agent and companion are different things:** Gemini is the model; the agent is server code (instructions, tools, permissions, retrieval); the companion is the character the user sees.

1. Code identifies the user and the context. Inside a shared book, only that space is searchable. In a private companion chat, the user's own memories and spaces they actively belong to.
2. Gemini turns the question into a plan: dates, people, places, intent (find, first, latest, photos). Code validates it. A plan can narrow the scope, never widen it.
3. `search_memories()` runs **as the user** (RLS applies): date and scope filters, then meaning and keyword search. "First" and "last" are answered by date order, not similarity.
4. Original sources are loaded again as the user.
5. Gemini answers only from them and cites IDs; code rejects unknown IDs.
6. The answer shows date, excerpt, photos where relevant and a link. If nothing matches, it says so.

**Indexing** happens when the author chooses "Add to memories" on an entry or page (a private entry is never sent to AI without that action). Editing or deleting a source removes its derived memories. Personal and shared memories are separate rows with separate scope.

"Our last birthday" relies on confirmed important dates, with keyword search as a fallback. Photo questions rely on captions, the surrounding text and, when requested, image descriptions.

## Infrastructure

| When | Needed |
|---|---|
| Spaces and book | Supabase only (database, Auth, Realtime settings) |
| Memory | `pgvector`; Vertex AI with local credentials; billing confirmed |
| Photos, voice, video | Supabase Storage (Free: 50 MB per file, 1 GB total, so short videos) |
| Deployment | Vercel; Cloud Run for AI |
| Not needed | Firestore, custom SMTP, Google sign-in, live voice model, extra servers |

Two people can be demonstrated on one computer with two browser profiles. Two separate devices need deployment.

## Build order (proposed)

| Step | Work | Done when |
|---|---|---|
| 1 | Apply diary migration and verify | Live permission tests pass |
| 2 | Spaces, invite link, membership | Two accounts share a space; a third cannot |
| 3 | Live channel trial, then the open book | Both type at once; reconnect loses nothing |
| 4 | Memory indexing and finder | A question returns the right entry or page with a link |
| 5 | Photos in diary and book | Private upload and display |
| 6 | Companion: appearance, personality, chat | Uses only authorised memories |
| 7 | Deploy and rehearse | Live demo works |
| Then | Voice, video, dates, cards, letters, rituals, notifications, deletion workflow | Tracked in traceability |

## Decisions needed

1. Can anyone write on the other person's page? Proposed: no.
2. What starts a new spread? Proposed: one per day by default, plus "New spread".
3. Can past pages be edited by their author? Proposed: yes, marked "edited".
4. Live typing: always visible while writing in the open book, or may a writer pause it? Proposed: a pause switch, with the state visible to both.
5. AI indexing by an explicit "Add to memories" action? Proposed: yes.
6. Gemini location `global` instead of `us-central1`, where the chosen model is not listed.
