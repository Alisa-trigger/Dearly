# Implementation status

Per-requirement status, tests and evidence for all 293 requirements: [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md). `MASTER_SPEC.md` stays as originally written.

Last updated 2026-12-01.

Order set by the owner on 2026-12-01: reminders, letters, voice, Understanding Cards, semantic search, Find dates, media, cleanup, password reset, space deletion, account deletion.

## Phase 1 feature groups

| # | Group | State | What is missing |
|---|---|---|---|
| 1 | AI companions and Find dates | Blocked for live use | Google Cloud billing is off, so no model answer has been seen on staging. Saving recognised dates depends on group 4 |
| 2 | Media uploads | Not started | Needs a migration and the Supabase secret key on the server (owner approval) |
| 3 | Media cleanup worker | Not started | A queue and an unused delete function exist |
| 4 | Reminders and recurrence | Implemented, locally verified | Owner must apply `20261201000000_reminders.sql`; then live and browser tests. No notification when the app is closed |
| 5 | Voice | Not started | Depends on group 2; transcription needs the AI service |
| 6 | Letters | Not started | Needs a migration; attachments depend on group 2 |
| 7 | Understanding Cards | Not started | Needs a migration |
| 8 | Semantic search | Not started | Needs a migration and embeddings (AI service) |
| 9 | Password reset | Screens exist, switched off | Needs reset email delivery |
| 10 | Shared-space deletion | Not started | Must cover groups 2 to 8 |
| 11 | Account deletion | Not started | Essential. Policy in [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md); must cover groups 2 to 8 |

## Group 1 in detail

| Item | State |
|---|---|
| Personal Agent, Shared Memory Agent, Find dates | Built earlier; verified with the real model on a developer machine (2026-11-29); blocked on staging |
| Writing help (diary and own book page) | Implemented, rules unit-tested; no real model answer yet |
| Memory rediscovery on the home page | Implemented (dates only, no AI); see TESTING_STATUS.md |
| Clear messages when AI is off or over its limit | Implemented, unit-tested |
| Usage limits | Per server instance, in memory. Durable limits need a migration |
| Usage tracking | Not built |
