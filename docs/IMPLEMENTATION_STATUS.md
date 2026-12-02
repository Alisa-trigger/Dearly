# Implementation status

> **Current status (2026-12-03):** see [RELEASE_READINESS.md](RELEASE_READINESS.md). Older tables below are history and may be out of date.

Per-requirement status, tests and evidence for all 293 requirements: [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md). `MASTER_SPEC.md` stays as originally written.

Last updated 2026-12-02.

Order set by the owner on 2026-12-01: reminders, letters, voice, Understanding Cards, semantic search, Find dates, media, cleanup, password reset, space deletion, account deletion.

## Phase 1 feature groups

| # | Group | State | What is missing |
|---|---|---|---|
| 1 | Reminders and recurrence | Implemented, locally verified | Owner must apply `20261201000000_reminders.sql`; then live and browser tests. No notification when the app is closed |
| 2 | Letters | Not started | Needs a migration; attachments depend on media uploads |
| 3 | Voice | Not started | Depends on media uploads; transcription needs the AI service |
| 4 | Understanding Cards | Not started | Needs a migration |
| 5 | Semantic search | Not started | Needs a migration and embeddings (AI service) |
| 6 | AI companions and Find dates | Blocked for live use | Google Cloud billing is off, so no model answer has been seen on staging. Saving recognised dates uses reminders |
| 7 | Media uploads | Not started | Needs a migration and the Supabase secret key on the server (owner approval) |
| 8 | Media cleanup worker | Not started | A queue and an unused delete function exist |
| 9 | Password reset | Screens exist, switched off | Needs reset email delivery |
| 10 | Shared-space deletion | Not started | Must cover every other feature |
| 11 | Account deletion | Not started | Essential. Policy in [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md); must cover every other feature |

## AI companions and Find dates in detail

| Item | State |
|---|---|
| Personal Agent, Shared Memory Agent, Find dates | Built earlier; verified with the real model on a developer machine (2026-11-29); blocked on staging |
| Writing help (diary and own book page) | Implemented, rules unit-tested; no real model answer yet |
| Memory rediscovery on the home page | Implemented (dates only, no AI); see TESTING_STATUS.md |
| Clear messages when AI is off or over its limit | Implemented, unit-tested |
| Usage limits | Per server instance, in memory. Durable limits need a migration |
| Usage tracking | Not built |

## Updated 2026-12-02

| Item | State | What is missing |
|---|---|---|
| Reminders and recurrence | Live in the database (migration 1). Follow-up `20261202000000` pending | Owner applies it; then deploy and browser tests |
| Upcoming Events | Implemented, locally verified | Owner applies `20261202010000` (after `20261202000000`); then deploy, live and browser tests. Milestones not built |
| Several sources per event or reminder | Implemented, locally verified | Same migration |
| Agent tools for reminders and events | Implemented, unit-tested with a scripted model | No real model answer yet. Needs a test key (see AI_PROVIDERS.md) or billing |
| Light brutalist style | Done on shared styles | Full redesign still later |
| Letters | **Staging verified** (migration applied 2026-12-02; live permissions 5/5; staging journey 67/67; real-model drafting test passed) | Attachments and scheduled delivery not built |
| Understanding Cards | Implemented, locally and real-model verified | Owner applies `20261203010000_understanding_cards.sql`; then deploy, live and browser tests |
| Password reset, account deletion, space deletion, milestones, media, voice, semantic search | Not started | Next, in that order |
