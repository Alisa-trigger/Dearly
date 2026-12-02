# Progress log

Times are Pakistan time (UTC+5).

## Status

| State | Items |
|---|---|
| Completed and verified | Foundation, email sign-up and login, profile RLS, autopush |
| In progress | Private diary (migration not yet applied) |
| Blocked | Gemini testing (no call made yet); event credits; owner designs |
| Not started | Agents, shared spaces, media, voice, deployment |
| Not yet verified | Diary on the real project; billing; phone layout |

## Operations

### 0. Read-only inspection (2026-11-29)

- Objective: understand the existing project and tools.
- Result: repository held `README.md`, `LICENSE` and `autopush.ps1`; no application code or env files.
- Tools: Node 24.3.0, npm 11.4.2, pnpm 11.5.0, bun 1.3.12, git 2.50.1.
- Google Cloud CLI 594.0.1 runs from Git Bash only; no account or project set.
- Not found: Supabase CLI, Vercel CLI, Docker, GitHub CLI.
- Constraint: 3.9 GB RAM.
- Note: the `autopush.ps1` watcher pushed commit `d99fea3`; it has since been stopped.

### 1. Repository safety and records (2026-11-29 15:44)

- Objective: ignore secrets before any exist, and start the development record.
- Files: `.gitignore`, `.env.example`, `docs/PROGRESS_LOG.md`, `docs/DECISION_LOG.md`.
- Verification: watcher not running; `main` matched `origin/main`; ignore rules checked with `git check-ignore`.
- Next: check current official documentation for Supabase Auth, Next.js, ADK and Gemini.

### 2. Official documentation check (2026-11-29)

- Objective: confirm packages and patterns before choosing them.
- Files: none.
- Result: Next.js 16.4.6 (`proxy.ts`); `@supabase/ssr` 0.12.7; `@supabase/supabase-js` 2.119.2; `@google/adk` 2.5.0; `gemini-3.8-flash`; `gemini-embedding-001`.
- Not yet verified: against installed packages or live APIs; embedding dimension; ADK TypeScript multi-agent API; Vertex AI region.
- Warning: ADK quickstart requires Node 24.13.0+ and npm 11.8+; installed are 24.3.0 and 11.4.2.

### 3. Requirements traceability (2026-11-29)

- Objective: record every requirement so none is dropped.
- Files: `docs/REQUIREMENTS_TRACEABILITY.md`.
- Verification: 180 rows, unique IDs, consistent columns and statuses.
- Next: architecture, schema, security, API, agent, testing and roadmap documents.

### 4. Architecture, database and security design (2026-11-29)

- Objective: design Supabase Auth, the schema and access rules before migrations.
- Files: `docs/SYSTEM_ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/SECURITY_MODEL.md`, `docs/DECISION_LOG.md`, `.env.example`.
- Verification: design review only; nothing applied to a database.
- Next: remaining project documents.

### 5. Remaining project documents (2026-11-29)

- Objective: complete the required document set, including the authentication plan.
- Files: product spec, agent architecture, API contracts, testing strategy, roadmap, environment setup, deployment guide, hackathon submission; traceability (DOC-01 to IMPLEMENTED).
- Verification: all 14 documents exist and are non-empty. Content describes planned work and says so.
- Next: scaffold Next.js with TypeScript, Tailwind and ESLint; then Supabase clients and authentication.

### 6. Next.js foundation (2026-11-29, finished after a session restart)

- Objective: minimal Next.js app with TypeScript, Tailwind and ESLint.
- Files: `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `src/app/`.
- Commands: `pnpm add ...`, `pnpm check` (typecheck, lint, build).
- Result: Next.js 16.4.6, React 19.3.1, Tailwind 4.3.5, TypeScript 5.9.3, ESLint 9.39.5.
- Verification: typecheck, lint and build passed; `GET /` on the production server returned 200.
- Issues: the first check run was cut off by a session end and was rerun. A stray `package-lock.json` in the user folder caused a root warning; fixed with `turbopack.root`. Low free memory (345 MB).
- Note: ESLint 9 is flagged deprecated; kept for compatibility with `eslint-config-next`. No test runner yet.
- Next: Supabase clients, `proxy.ts`, migrations with RLS, authentication.

Run locally: `pnpm install`, then `pnpm dev`; `pnpm check` before committing.

### 7. Approved decision: independent shared copies (2026-11-29)

- Objective: record the decision and correct the design before implementation.
- Files: database schema, security model, architecture, API contracts, agent architecture, testing strategy, traceability, decision log, new `docs/PROJECT_GUIDE.md`.
- Correction: removed `shared_entries.source_entry_id` (members could have read it); added a private provenance table and separate shared media.
- Verification: document review only. No migrations, sharing code or tests exist yet.
- Environment: `.env.local` is ignored; Supabase URL and publishable key set; secret key empty. Connection not yet tested.
- Open: account deletion and former-member handling of shared copies.
- Next: Operation 8, Supabase clients, `proxy.ts`, profiles migration and authentication.

### 8. Approved decisions: account deletion, former members, letters (2026-11-29)

- Objective: record decisions 10 to 12 with edge cases, criteria and tests.
- Files: new `docs/DELETION_AND_LETTERS.md`; schema, security, API, testing, roadmap, guide, traceability, decision log.
- Design changes: nullable author columns so account removal cannot cascade into shared content; separate sent-letter tables; deletion request table.
- Verification: document review only. Nothing built or tested.
- Note: the instruction ended mid-sentence ("These decisions should not unnecessarily block"); read as "block current work".
- Open: items marked proposed in DELETION_AND_LETTERS.md.
- Next: Operation 9, Supabase clients, `proxy.ts`, profiles migration and authentication.

### 8b. Final decisions on the seven defaults (2026-11-29)

- Objective: record decisions 13 to 19, including consent-based ownership transfer.
- Files: deletion and letters rules, schema, security, API, testing, guide, environment setup, traceability, decision log.
- Interpretation: decision 16 keeps the recipient copy under both deletion choices.
- Verification: document review only. Nothing built or tested.
- Open: offer and closure periods and related closure details (proposed).
- Next: Operation 9, authentication.

### 9. Authentication code and first migration (2026-11-29)

- Objective: Supabase Auth with server-side sessions, and profiles with RLS.
- Files: `src/lib/`, `src/features/auth/`, `src/app/` auth pages and routes, `src/proxy.ts`, `supabase/migrations/20261129000000_profiles.sql`, `supabase/tests/`, test configs.
- Packages: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `server-only`; `vitest`, `dotenv` (dev).
- Verified: typecheck, lint, 16 unit tests, build; signed-out redirects and bad-link handling on a local production server; Supabase reachable (email on, confirmation required, Google off).
- Not verified: sign-up, email links, login, logout, reset, profile trigger, RLS. The migration is not applied and RLS tests have not run.
- Git: committed locally, not pushed until verified.
- Next: owner applies the migration; run RLS tests and a live sign-up.

### 9b. Authentication simplified (2026-11-29)

- Objective: align with decision 20.
- Files: auth actions and pages, `src/lib/auth/signup-policy.ts` and test, `supabase/e2e/`, `vitest.e2e.config.mts`, `package.json`, `.env.example`, documents.
- Fixed: `test:rls` pointed at a renamed config file and had failed before running.
- Environment: Node 24.22.3, npm 11.19.1. Migration appears applied (profiles table refuses anonymous reads). Confirm email still on.
- Not run: `test:rls`, `test:auth`.
- Git: local only; `64a3cea` held at the owner's request.

### 10. Safe autopush (2026-11-29)

- Objective: rebuild the watcher to decision 21.
- Files: `autopush.ps1`, `scripts/test-autopush.ps1`, guide, decision log, traceability.
- Verification: 30 of 30 assertions on temporary repositories with a local remote.
- Found and fixed: a first check run created a lockfile and one-shot mode gave up instead of retrying; a weak assertion had hidden it.
- Not done: not started on this repository; never run against GitHub.

### 11. Live authentication verification (2026-11-29)

- Environment: Confirm email turned off by the owner; migration applied.
- Result: `pnpm check` passed (19 unit tests); `pnpm test:rls` 6/6; `pnpm test:auth` 6/6; no test users left behind.
- Found and fixed: the first `test:auth` run failed 4 of 6 because the test server inherited `NODE_ENV=test`, so Next.js ignored `.env.local`. The app correctly refused sign-up without the flag.
- Not covered: manual browser check, session expiry, email verification, password reset, Google.
- Git: local only; push awaits owner approval.

### 12. Interim design and autopush start (2026-11-29)

- Pushed `64a3cea` to `016880c` to `main` on owner instruction.
- Files: design tokens and styles, `src/components/`, home, auth and dashboard pages.
- Verification: `pnpm check` passed; `pnpm test:auth` 6/6; screenshots of home and register reviewed. Dashboard and mobile widths not visually checked.
- `AGENTS.md` (generated by `next dev`) committed.
- Next: start autopush in its own window; then the private diary.

### 13. Autopush started (2026-11-29)

- The separate PowerShell window closed within seconds (cause unknown); the watcher runs as a background task of the coding session instead.
- It stops when that session ends. To run it yourself: `powershell -ExecutionPolicy Bypass -File .utopush.ps1`.

### 14. Private diary (2026-11-29)

- Objective: create, view, edit and delete private entries with owner-only access.
- Files: `supabase/migrations/20261129010000_private_diary.sql`, `src/features/diary/`, `src/app/diary/`, dashboard, tests in `supabase/local`, `supabase/tests`, `supabase/e2e`.
- Added dev dependency: `@electric-sql/pglite`.
- Verified: `pnpm check` (36 tests, including 9 on local Postgres); `pnpm test:auth` sign-in flow.
- Not verified: migration on the real project; `diary.rls.test.ts`; `diary-flow.test.ts`; screens in a browser.
- Not built: autosave, rich text, search, calendar, history, pinning, images, audio.
- Git: autopush held until the live tests pass.

### 15. Product realignment (2026-11-29)

- Objective: correct the product interpretation before more features.
- Files: new `docs/SHARED_BOOK_AND_MEMORY.md`; traceability (19 rows added, none removed), product spec, roadmap, guide, decision log.
- Research: Supabase Realtime, Yjs and Storage documentation. Nothing tested.
- Noted: diary migration still not applied.
- Next: owner approval of the design and build order.

### 16. Open-book revision, username invitations, redesign proposal (2026-11-29)

- Pushed `b525e13`, `6085fe6`, `bff67b0` on owner instruction and removed the push hold. The diary code is pushed but unverified on the real project.
- Files: shared book design, new `USERNAME_INVITATIONS.md`, `UI_DIRECTION.md`, `design/redesign-mockup.html`, traceability, related documents; `package.json` (`autopush` script).
- Verification: `npm run autopush` refused to start a second watcher, as designed; mock-up screenshot reviewed.
- Failure: a documentation script stopped on an ID pattern that skipped `DB-` and `UX-`, then a follow-on check hung and was stopped. Nothing was lost.
- Correction: earlier requirement counts omitted `DB-` and `UX-` rows (245, not 235, before this change).
- Not done: no app code, migrations or infrastructure changes.

### 17. Foundation verified; MVP review pack (2026-11-29)

- Found the diary migration already applied (read-only check).
- Verified on the real project: `test:rls` 13/13, `test:auth` 10/10, `pnpm test` 36/36; no test users left. One earlier local-test run reported a failed file with no tests; it passed on rerun, cause unknown.
- Files: `MVP_PLAN.md`, `SCOPE.md`, mock-up and screenshots, invitation and book designs, traceability, decision log.
- Owner: likes the mock-up for now.
- Not done: no app screens changed; no migrations or infrastructure changes.

### 18. Step 1: redesign, usernames, spaces, invitations (2026-11-29)

- Files: design tokens, navigation and screens; `src/features/people/`; `/people`, `/spaces/[id]`, `/welcome/username`; migration `20261129020000`; local and flow tests.
- Verified: typecheck, lint, 51 tests (13 on local Postgres for the new migration), build; `test:auth` 10/10 against the project.
- Not verified: the new migration on the project; invitation screens end to end; simultaneous requests.
- Migration not applied. The live book is not started.

### 19. Full audit (2026-11-29)

- Files: `docs/audit/AUDIT_REPORT.md`, `docs/audit/REQUIREMENTS_MATRIX.md`. No code, database or infrastructure changes.
- Checks: typecheck passed; 51 tests passed.
- Found: two privacy gaps in the unapplied spaces migration (unlimited username testing; space name shown after removal). Do not apply it until fixed.
- Next: owner review.

### 20. Reconciliation and migration review (2026-11-29)

- Files: new `MASTER_SPEC.md` (verbatim, extracted from the session transcript on this machine), `audit/MIGRATION_REVIEW.md`; two-agent architecture; 7 added requirements; matrix and audit updated; spaces migration and its tests revised; People search handles the new result.
- Verified: typecheck, lint, build, 56 tests; live profile and diary tests 13/13; no test users left.
- Not done: migration not applied; its 4 live tests skip; no AI work.

### 21. Final decisions, pre-deployment check, model test (2026-11-29)

- Files: decision 28 across design documents; 18 requirements added (292); `GOOGLE_CLOUD_CHECKLIST.md`; undo script; `.env.example` locations.
- Pre-check: spaces migration NOT READY (null answer accepts; ownerless space stays active; possible false `ok`). File unchanged and not applied.
- Google: generation (`us`) and embedding (`us-central1`) test calls HTTP 200. Billing link and credits unverified.
- Not run: live database tests (they write to the project).

### 22. Three pre-deployment fixes and privacy notice (2026-11-29)

- Files: spaces migration, undo script, invitation action and tests, concurrency tests, companion notice page, review and related documents.
- Added dev dependencies: `embedded-postgres`, `pg`, `@types/pg` (its install script stays blocked; not needed on Windows).
- Verified: 59 tests, 4 concurrency tests (2 fail against the old SQL), typecheck, lint, undo script.
- Not done: migration not applied; live database not modified; live tests not run; notice page not checked in a browser.

### 23. Autopush set to one second (2026-11-29)

- Defaults: 1 second without changes; checks and secret scan unchanged.
- Verified: 30 of 30 watcher tests on temporary repositories.

### 24. Pre-approval checks (2026-11-29)

- Diary count 1 to 0: owner confirmed an intentional deletion.
- Files: `scripts/backup*.mjs`, `scripts/verify-backup.mjs`, restore test, `BACKUP_AND_RECOVERY.md`.
- Backup taken (read-only) and restore rehearsal passed; 60 tests.
- Companion page checked at 1100 and 390 px against a local stand-in for Supabase: no controls, no AI code, no diary requests.
- Live database not modified; spaces migration not applied.

### 25. Spaces verified; Personal AI Companion (2026-11-29)

- Spaces migration applied by the owner; live tests 26/26 and app tests 15/15.
- Built: consent, chat with source links, Find dates, limits, retry, 2-minute deadline.
- Verified: 72 unit tests, 9 real-Gemini tests, desktop and phone screenshots. Answers about 9 s after searching first.
- Not built: semantic search, saved dates and reminders, saved chats, voice, ADK.

### 26. Our Diary database (2026-11-29)

- Migration `20261130000000_shared_books.sql` and undo script written; NOT applied.
- Verified locally: 91 tests (19 for books), 6 concurrency tests, undo, typecheck, lint.
- Not verified: live delivery, removal from the live feed, storage policies on Supabase.
- Next: owner approval, then the open-book screens.

### 27. Open book and Shared Memory Companion (2026-11-29)

- Corrective migration `20261130010000_book_fixes.sql` written, tested locally, NOT applied.
- Verified live: two-browser book test 28/28; permissions 35 (1 skipped until the fix); app flows 15/15; real Gemini 15/15.
- Found: Supabase's cache can re-serve a file a removed member had already downloaded; never-fetched files are refused. Media screens must serve files through the app server.
- Not built: media upload screens, past-contribution removal screen, embeddings, reminders, voice.

### 28. Corrective migration verified (2026-11-29)

- `20261130010000_book_fixes.sql` applied by the owner. Live: draft kept on empty resume, rollback and version checks, paused uploads/upsert/signed link/move/copy refused, removal queues files.
- Live defects: resume with different text discards the draft; 40 simultaneous uploads stored 22; malformed path raises an error; no worker deletes queued files; space deletion misses unrecorded files.
- Proposed `20261130020000_book_media_hardening.sql` (NOT applied); client now merges a stored draft before resuming.
- Not built: cleanup worker, upload through the server, book tables in the backup script.

### 29. Media hardening revised (2026-11-29)

- Revised the unapplied `20261130020000_book_media_hardening.sql`: resume fix, malformed paths, deletion queue, no browser file uploads or deletes. NOT applied.
- Deferred to the server upload work: reservations, expiry, cancellation, attachment deletion, retry tracking, orphan sweep.
- Restored the removed upload and file-read tests. Local tests now run separately on the applied and proposed schemas (`supabase/applied-migrations.json`; add a file there only after the owner applies it).
- Local: unit 46; applied 64; proposed 70; concurrency 7 (2 proposed-only skipped) and 9. Live tests not run.
- Account deletion is unchanged. The choice to delete one's contributions (ACD-01) is still to be built.

### 30. Media hardening applied (2026-11-29)

- Fresh backup verified first (`2026-11-29T18-42-15`). `20261130020000_book_media_hardening.sql` applied by the owner in the SQL Editor.
- Owner's check: only the `book media: read` policy remains, upload helper removed, delete trigger added, resume fixed.
- Browser-write tests are now permanent. The old direct-upload tests were removed because those rules no longer exist.
- Live checks for uploads, upsert, move, copy, records, resume, malformed paths and space deletion are written, NOT run.
- No server upload, cleanup worker or single-file deletion yet.

### 31. Deployment preparation (2026-11-29)

- Target: Vercel. Vertex AI through workload identity federation (no stored key); local development unchanged.
- Added security and no-index headers, `.vercelignore`; the home page now shows Our Diary and Our Memories as available.
- Passed: 49 unit tests, typecheck, lint, production build, local production smoke test. Database tests not rerun (no database change).
- Not deployed yet: needs the owner's Vercel and Google Cloud sign-in.

### 32. Private staging deployed (2026-11-30)

- Live at https://dearly-staging-murex.vercel.app (Vercel Hobby). Registration closed at Supabase and in the app.
- Keyless Vertex AI set up: service account `dearly-staging-ai` (role Vertex AI user only), workload identity pool `vercel-staging`; `sts` API enabled.
- Verified live: two-account book test 28/28; sign-in, session, sign-out, invitations, diary privacy, phone layout; live permission tests 40 passed, 1 skipped.
- NOT working: both companions. Google returns `BILLING_DISABLED` for `dearly-516209`; the owner must enable billing.

### 33. Feature group 1, parts that do not need billing (2026-11-30)

- Writing help (diary: can apply; own book page: suggestion only), Look back on the home page, plain AI error messages, double-click guard. Consent version 2: companion must be turned on again.
- Passed: 64 unit tests, typecheck, lint, build. Staging: 29 passed; 6 AI checks fail with `BILLING_DISABLED`.
- No migration. Live data unchanged by the checks.

### 34. Reminders and AI provider switch (2026-12-01)

- Proposed `20261201000000_reminders.sql` (NOT applied): personal and shared reminders, recurrence, history, duplicate protection, source links.
- Reminder page, home section, entry and Find dates actions; agent tools `list_reminders` and `propose_reminder`; consent version 3.
- Provider switch (Vertex default; Developer API only for listed test accounts). No Developer API call made.
- Local tests found a permission hole in the first draft (a member could edit another's shared reminder); fixed before commit.
- Not deployed: waiting for the migration.

### 35. Upcoming Events, multiple sources, agent planner tools, brutalist styling (2026-12-02)

- Reminders migration `20261201000000` confirmed live (tables and four functions). Follow-up `20261202000000` (delete with entry, detach) written, not yet applied. New `20261202010000_events_and_sources.sql` (events, event reminders, every source kept) written, not applied.
- Built: Events page (coming up, calendar, past, filters), home-page section, event forms, Find Dates saving events with stated-versus-worked-out dates, agent tools `list_events`, `propose_event`, `list_reminders`, `propose_reminder` with all sources and consent filtering. Consent version 4.
- Light brutalist style on the shared button, input, card, tag and navigation styles; delete confirmations are red.
- Local: 101 unit tests; reminders and events database tests 43 (new migrations loaded) and 21 (applied schema). Live: reminders permission tests passed before this change. Not run: events live tests, browser tests, any real model call.
- Repository: a corrupt GitHub-branch pointer was repaired; the watcher was restarted.

### 36. Migrations applied, staging verified, free-tier agents proven (2026-12-02)

- Owner applied `20261202000000` (confirmed already present) and `20261202010000` (check row matched). Live permission suite: 48 passed, 1 skipped. Staging redeployed.
- Staging two-account journey: events, reminders, spaces, privacy, phone layout pass; the 6 AI steps fail because Vertex AI billing is off.
- Free-tier key added locally. Real-model tests on invented data: 13 passed. A config bug (missing `@` alias in the AI test config) was found and fixed.

### 37. Staging AI for test accounts; Letters built (2026-12-02)

- Staging now answers AI for `synthetic_amna` and `synthetic_sara` only; an unlisted account is refused with nothing sent. Full staging journey: 50 of 50 passed with live AI and zero browser errors.
- Letters: migration `20261203000000_letters.sql` (NOT applied), pages for received, sent and drafts, envelope and unfolding paper (reduced-motion safe), preview and confirmed send, letter drafting help. Local: 18 database tests, simultaneous-send test, 103 unit tests.
- Not built: letter attachments, scheduled delivery, milestones, voice, media, Understanding Cards, password reset, account and space deletion, semantic search.

### 38. Letters verified on staging (2026-12-02)

- Owner applied `20261203000000_letters.sql` (check row matched). Live permission suite 53 passed, 1 skipped. Staging journey 67 of 67. Real-model letter drafting passed.
- A test-ordering mistake (drafting help tried before the companion was on) was fixed in the script, not the app.

### 39. Understanding Cards built (2026-12-03)

- Migration `20261203010000_understanding_cards.sql` (NOT applied): two tables, seven functions. Cards page with private/shared status, share with a person or a space, stop sharing, delete; optional question suggestions (kind name only); agent tool `list_understanding_cards` with citation checks.
- Local: 15 database tests, 124 unit tests. Real model (invented data): attributes a shared card and cites it; declines to diagnose; uses nothing when nothing is shared. Live permission tests and the staging journey are written, not run.

### 40. Account deletion, space deletion and recovery verified on staging (2026-12-03)

- Migration `20261204000000_account_and_space_lifecycle.sql` applied by the owner; all six functions, the audit table and the new column confirmed live.
- Live permission tests 5/5 (bad choice, signed-out refused, own account only, audit row has no id or name, owner-only space deletion with a week's wait and exact name, ten simultaneous deletions give exactly one `ok`). Applied-schema local suite 159/159.
- Staging journey at `a14169e`: 116 passed, 0 failed. Covers account deletion with each screen, wrong password refused, real deletion, login gone, old session closed, audit row, take-over of an ownerless space, space deletion request/notice/cancel/early/wrong name/exact name, recovery link (used and made-up links refused), and the full Understanding Cards, Letters and Events journeys again.
- Found by the journey: after a wrong password the deletion form emptied itself. It now keeps the person's choices.
- Not verified: the password-reset request form (the switch stays off because Supabase's built-in email only reaches team addresses). Its attempt limiter has unit tests only. Storage cleanup has no worker; no uploads exist yet.

### 41. Release verification (2026-12-03)

- Deployed app code `2e441a3`. Results, risks and product gaps are in [RELEASE_READINESS.md](RELEASE_READINESS.md).
- Added `scripts/security-audit.mjs` and `scripts/release-check.mjs`; the live permission suite now runs one file at a time.
