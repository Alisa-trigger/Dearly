# API contracts

> Planned invitation actions: [USERNAME_INVITATIONS.md](USERNAME_INVITATIONS.md). They replace the email invitation operations once approved.

**Implementation state: auth actions and diary `saveEntry` / `deleteEntry` exist. Everything else is a planned outline.** Exact schemas are added with each module.

## Conventions

- Server Actions for form mutations; Route Handlers for callbacks, uploads, AI and scheduled jobs.
- Every call verifies the user and validates input with a schema.
- Result: `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.

| Status | Code |
|---|---|
| 400 | `invalid_input` |
| 401 | `unauthenticated` |
| 403 | `forbidden` |
| 404 | `not_found` (also used to hide others' records) |
| 409 | `conflict` |
| 413 | `too_large` |
| 429 | `rate_limited` |
| 502 | `ai_unavailable` |
| 500 | `internal` |

## shareEntry (planned)

Input: `{ entryId, spaceId, mediaIds: [] (default none), confirmed: true }`. Requires ownership of the entry and active membership of the space.

Output: `{ sharedEntryId }`. Errors: `invalid_input` (not confirmed), `not_found` (not the caller's entry or media), `forbidden` (not a member).

Copies title, body, date and only the listed media. Responses to other members never contain the original entry ID or sharing metadata. Updating or deleting a diary entry and a shared entry are separate operations.

## deleteAccount (planned)

Input: `{ sharedContent: "delete" | "anonymise", confirmed: true }` after recent re-authentication. No default. Output: `{ requestId, status }`. Errors: `invalid_input`, `unauthenticated`, `conflict` (already running).

## Former member operations (planned)

`listMyPastContributions()` returns only the caller's items. `deleteMyPastContribution({ type, id, confirmed: true })`; anything not authored by the caller is `not_found`.

## Ownership and closure (planned)

`offerOwnership({ spaceId, userId })`, `acceptOwnership({ offerId })`, `declineOwnership({ offerId })`, `exportSpaceData({ spaceId })`. Accept is allowed only for the invited active member; a second acceptance returns `conflict`.

## sendLetter (planned)

Input: `{ letterId, recipientId, mediaIds: [], requestKey, confirmed: true }`. Output: `{ sentLetterId }`. Errors: `invalid_input`, `not_found`, `forbidden` (ineligible recipient). Also: `listReceivedLetters`, `listSentLetters`, `deleteReceivedLetter`. It replaces the earlier `share` letter operation.

## Operations by module

| Module | Operations |
|---|---|
| Auth | signUp, signIn, signOut, requestReset, updatePassword, signInWithGoogle; `GET /auth/confirm`, `GET /auth/callback` |
| Profile | get, update, updatePreferences, exportData, deleteAccount |
| Companion | create, update, get |
| Diary | list, search, get, create, saveDraft, update, delete, pin, favourite, listVersions |
| Media and voice | `POST /api/media`, getSignedUrl, delete; `POST /api/voice/transcribe` |
| Spaces | create, update, delete, listMembers, removeMember, leave |
| Invitations | create, list, accept, decline, revoke |
| Shared journaling | shareEntry, createSharedEntry, addContribution, react, comment, listPrompts, answerPrompt |
| Cards | create, update, delete, share, revoke, listSharedWithMe |
| Letters | create, update, listVersions, requestRewrite, send (see sendLetter) |
| Memory | `POST /api/memory/process` (approved entry), `POST /api/memory/ask`, update, delete |
| Dates and reminders | listCandidates, confirm, reject, edit, listUpcoming, setPreferences; `POST /api/jobs/reminders` (secret protected) |
| Notifications | list, markRead, setPreferences |
| Agents | `POST /api/agent/chat` |
