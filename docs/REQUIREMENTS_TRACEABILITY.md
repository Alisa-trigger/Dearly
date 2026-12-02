# Requirements traceability

Source of truth: the Dearly master specification (2026-11-29) and the product owner's later additions on authentication, Git workflow and traceability. `§` is the master specification section; `A` marks an addition.

**Statuses:** NOT STARTED, IN PROGRESS, IMPLEMENTED, TESTED, BLOCKED, DEFERRED (needs a written reason).

**Priority** sets build order only. Every row is required. **P0** security and the two demo journeys. **P1** core application. **P2** remaining product capability.

**Rules**

1. Never silently remove or simplify a requirement.
2. Placeholder UI is not IMPLEMENTED.
3. TESTED needs evidence in the Evidence column.
4. If something cannot be finished by the deadline, record what remains and why.
5. For a technical limitation, propose an alternative that keeps the user-facing requirement.
6. Update this file after every meaningful milestone, and keep it consistent with the other documents and the code.
7. Audit every row before declaring the project complete.
8. At the end of each phase, report completed, tested, pending, blocked and deviations.

A feature is done only when its UI and backend work, data persists, permissions are enforced, errors are handled, tests pass and behaviour is verified (§21).

## Working process

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| PRC-01 | 1,20 | Read-only inspection before changes; preserve existing work | P0 | Report of folder, Git, tools, cloud, env files | TESTED | PROGRESS_LOG | Operation 0 commands | |
| PRC-02 | 2.1-2.3 | Report before and after each meaningful operation; show failures | P0 | Every operation has both reports, with actual results | IN PROGRESS | | | |
| PRC-03 | 2.4 | Small verifiable stages; approval before destructive, paid or irreversible actions | P0 | No such action without approval | IN PROGRESS | | | |
| PRC-04 | 2.5 | Live progress log and decision log with status summary | P0 | Both updated per operation | IN PROGRESS | docs/ | | |
| PRC-05 | 2.6 | Phase and session summaries with exact next steps | P1 | Delivered at each phase and session end | IN PROGRESS | | | |
| PRC-06 | A,18 | Meaningful commits after verified operations; regular pushes to main; report hash, files, checks, result | P0 | History matches reports | IN PROGRESS | | e6f9510 | |
| PRC-07 | A,15,18 | No secrets, env files or sensitive data committed; .gitignore correct | P0 | Ignore check and secret scan before commits | IN PROGRESS | .gitignore | git check-ignore, scan before e6f9510 | |
| PRC-08 | A,18 | Run type check, lint, tests before commit; no broken or unverified milestones; no force push | P0 | Checks reported per commit | IN PROGRESS | | Operation 6: typecheck, lint, build | No test suite yet |
| PRC-09 | A | Safe autopush (decision 21); not started without approval of the tested version | P0 | scripts/test-autopush.ps1 passes; owner approves | TESTED | autopush.ps1 | 30 of 30 assertions, 2026-11-29 | Owner approval to start |
| PRC-10 | A | Traceability maintained; final full audit | P0 | This file current; audit delivered | IN PROGRESS | docs/ | | |

## Product principles

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| PRD-01 | 3 | AI is a bridge to human relationships; no dependency, manipulation or guilt | P0 | Agent instructions and tests reflect it | NOT STARTED | agents | | |
| PRD-02 | 3 | Not a generic chatbot or notes app, surveillance or monitoring tool; every feature serves journaling, memory, expression or connection | P0 | Design review passes | NOT STARTED | | | |
| PRD-03 | 3 | Serves couples, friends, siblings, parents and children, distant families, individuals | P1 | Copy and space model do not assume one relationship type | NOT STARTED | | | |

## Authentication and onboarding

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| AUTH-01 | 4.1,A | Supabase Auth only, with the official Next.js App Router SSR integration | P0 | No other auth provider; @supabase/ssr used | TESTED | src/lib/supabase | pnpm test:auth 6/6, 2026-11-29 | |
| AUTH-02 | 4.1,A | Email and password registration and login | P0 | Works against real project | TESTED | src/features/auth | pnpm test:auth 6/6, 2026-11-29 | Email confirmation off (demo) |
| AUTH-03 | A | Email verification | P0 | Unverified user cannot enter; link confirms | DEFERRED | src/app/auth/confirm | | Free plan email cannot reach arbitrary users; needs custom SMTP. Route kept |
| AUTH-04 | 4.1,A | Password recovery and reset | P0 | Reset link sets new password | DEFERRED | src/features/auth | | Same reason; disabled in UI and action |
| AUTH-05 | 4.1,A | Logout and secure session management; expired sessions handled | P0 | Session cleared; refresh works | TESTED | src/proxy.ts | pnpm test:auth 6/6, 2026-11-29 | Expired-session case not tested |
| AUTH-06 | A | Google OAuth architecture and configuration | P1 | Callback route and setup guide; sign-in works once credentials exist | DEFERRED | src/app/auth/callback | | Owner decision until credentials exist; hidden |
| AUTH-07 | 4.1,A | Protected routes and authenticated server operations; client checks never the only layer | P0 | Signed-out requests rejected server side | TESTED | src/lib/auth | pnpm test:auth 6/6, 2026-11-29 | Applies to pages built so far |
| AUTH-08 | A | Profile created automatically, linked to auth user ID | P0 | Trigger creates row on signup | TESTED | supabase/migrations | pnpm test:rls 6/6, 2026-11-29 | |
| AUTH-09 | A | Correct sessions across server and client components | P0 | Both read the same user | TESTED | src/lib/supabase | pnpm test:auth 6/6, 2026-11-29 | Browser client not yet used |
| AUTH-10 | A | Authentication and authorisation tested before diary and agent features | P0 | Auth and RLS tests pass first | TESTED | supabase/tests | pnpm test:auth 6/6, 2026-11-29; pnpm test:rls 6/6, 2026-11-29 | Repeat for each new table |
| AUTH-11 | 4.1 | User profiles and profile editing | P1 | Edits persist | NOT STARTED | | | |
| AUTH-12 | 4.1 | User preferences | P1 | Persist and take effect | NOT STARTED | | | |
| AUTH-13 | 4.1 | Onboarding, understandable without technical knowledge | P1 | New user reaches first entry | NOT STARTED | | | Designs |
| AUTH-14 | 4.1 | Companion creation during onboarding | P1 | Companion saved | NOT STARTED | | | CMP-01 |
| AUTH-15 | 4.1 | Shared-space invitation onboarding | P1 | Invited new user can join | NOT STARTED | | | SPC-02 |

## My Diary

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| DRY-01 | 4.2 | Create, edit, delete private entries | P0 | Persisted, owner only | TESTED | src/features/diary | test:rls 13/13, test:auth 10/10, 2026-11-29 | |
| DRY-02 | 4.2 | Autosave drafts | P1 | Draft survives reload | NOT STARTED | | | |
| DRY-03 | 4.2 | Rich or structured text | P1 | Formatting persists; rendered safely | NOT STARTED | | | |
| DRY-04 | 4.2 | Titles, dates, timestamps | P0 | Stored and shown | TESTED | src/features/diary | test:rls 13/13, test:auth 10/10, 2026-11-29 | |
| DRY-05 | 4.2 | Tags | P1 | Add, remove, filter | IN PROGRESS | src/features/diary | Unit tests | Add and remove; filtering not built |
| DRY-06 | 4.2 | Voluntary mood labels | P1 | Optional; never inferred | IMPLEMENTED | src/features/diary | Unit tests; saved in app flow | |
| DRY-07 | 4.2 | Image attachments | P1 | Private upload and view | NOT STARTED | | | SEC-06 |
| DRY-08 | 4.2 | Voice recordings and transcriptions on entries | P1 | Attached and viewable | NOT STARTED | | | VOX-01 |
| DRY-09 | 4.2 | Search and filtering | P1 | Finds only own entries | NOT STARTED | | | |
| DRY-10 | 4.2 | Calendar view | P2 | Entries by date | NOT STARTED | | | |
| DRY-11 | 4.2 | Entry history | P2 | Previous versions viewable | NOT STARTED | | | |
| DRY-12 | 4.2 | Favourite or pinned entries | P2 | Persisted | NOT STARTED | | | |
| DRY-13 | 4.2 | Private and explicitly shared states, clear before saving or sharing | P0 | Visibility shown at save and share | IN PROGRESS | src/features/diary | | Private label shown; sharing not built |

## Voice diary

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| VOX-01 | 4.3 | Record only after explicit action and consent; never in background | P0 | Mic off until pressed, released after | NOT STARTED | | | |
| VOX-02 | 4.3 | Secure upload or processing | P0 | Private storage, validated | NOT STARTED | | | SEC-06 |
| VOX-03 | 4.3 | Transcribe; user reviews and edits | P0 | Editable transcript | NOT STARTED | | | Google Cloud |
| VOX-04 | 4.3 | Optional generated title or draft | P1 | Optional | NOT STARTED | | | Google Cloud |
| VOX-05 | 4.3 | Save only after approval | P0 | Nothing saved without confirm | NOT STARTED | | | |
| VOX-06 | 4.3 | Audio kept per retention preference | P1 | Delete or keep honoured | NOT STARTED | | | AUTH-12 |
| VOX-07 | 4.3 | Playback where supported | P1 | Plays; fallback shown | NOT STARTED | | | |

## Shared spaces (Our Memories)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| SPC-01 | 4.4 | Create shared space | P0 | Creator is owner | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| SPC-02 | 4.4 | Invite, accept, decline | P0 | Only invitee can accept | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| SPC-03 | 4.4 | Remove members and manage membership | P0 | Removed member loses access | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| SPC-04 | 4.4 | Shared timeline and entries | P0 | Members only | NOT STARTED | | | |
| SPC-05 | 4.4 | Shared images and attachments | P1 | Members only | NOT STARTED | | | SEC-06 |
| SPC-06 | 4.4 | Comments or reactions | P2 | Members only | NOT STARTED | | | |
| SPC-07 | 4.4 | Shared prompts and activities | P2 | Visible to members | NOT STARTED | | | RIT-01 |
| SPC-08 | 4.4 | Shared memory search | P1 | Scoped to space | TESTED | src/features/companion | test:ai 15/15 (real Gemini), 2026-11-29 | Keyword search |
| SPC-09 | 4.4 | Space settings | P1 | Permissioned changes | NOT STARTED | | | |
| SPC-10 | 4.4 | Membership permissions; membership never exposes a private diary | P0 | RLS tests pass | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |

## Between Us and Unsaid Things

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| BTW-01 | 4.5 | Collaborative journaling with individual contributions | P1 | Each contribution attributed; edit own only | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BTW-02 | 4.5 | Shared writing prompts | P2 | Usable in a space | NOT STARTED | | | |
| BTW-03 | 4.5 | Private and unsent letters saved privately | P1 | Owner only | NOT STARTED | | | |
| BTW-04 | 4.5 | Optional AI letter editing | P1 | User chooses | NOT STARTED | | | Google Cloud |
| BTW-05 | 4.5 | Share only after explicit approval; never auto-send | P0 | No send path without user action | NOT STARTED | | | |
| BTW-06 | 4.5 | Letter history and status | P2 | States and versions visible | NOT STARTED | | | |
| UNS-01 | 4.6 | Private unsent letters for hard things, with draft saving | P1 | Private by default | TESTED | src/features/letters | Local database tests (18) and simultaneous-send test; live permission tests 5/5; staging two-account browser journey 67/67 on 2026-12-02 | Attachments (LTR-03) and scheduled delivery not built; no automated test of the server-side confirmation check on its own |
| UNS-02 | 4.6 | Emotional writing prompts | P2 | Optional | NOT STARTED | | | |
| UNS-03 | 4.6 | AI rewriting and tone adjustment | P1 | Original stays recoverable | NOT STARTED | | | Google Cloud |
| UNS-04 | 4.6 | Optional sharing after approval; no pressure to share | P0 | No nudging to share | NOT STARTED | | | |

## Understanding Cards

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| UND-01 | 4.7 | Create and edit cards (communication, appreciation, upset, dislikes, favourites, disagreements, current work, things to understand) | P0 | Persisted | VERIFIED ON STAGING | src/features/understanding | Local database tests (15) and schema tests | Migration 20261203010000 not applied; no browser or live test yet |
| UND-02 | 4.7 | Choose visibility; share with people or spaces | P0 | Only recipients read | VERIFIED ON STAGING | src/features/understanding | Local database tests: one person or one space, eligibility checked; strangers refused | Migration 20261203010000 not applied; no browser or live test yet |
| UND-03 | 4.7 | Revoke sharing | P0 | Access ends immediately | VERIFIED ON STAGING | src/features/understanding | Local database tests: revoking ends access on the next read | Migration 20261203010000 not applied; no browser or live test yet |
| UND-04 | 4.7 | AI summary of explicitly shared information only | P0 | Private cards excluded | VERIFIED ON STAGING | src/features/understanding | Scripted-model tests and real-model tests on invented data (cites only returned cards; says whose) | Migration 20261203010000 not applied; no browser or live test yet |
| UND-05 | 4.7 | Show source and sharing status | P0 | Visible on card and answer | VERIFIED ON STAGING | src/features/understanding | Card list shows Private or who it is shared with; answers name the card used | Migration 20261203010000 not applied; no browser or live test yet |
| UND-06 | 4.7 | No hidden profiling, diagnosis or emotion assumptions | P0 | Instructions and tests | VERIFIED ON STAGING | src/features/understanding | Rules in the agent's instructions, plus a real-model test that it declines to diagnose or guess feelings | Migration 20261203010000 not applied; no browser or live test yet |

## Memory Lane, Memory Finder, dates and life events

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| LAN-01 | 4.8 | Chronological timeline and memory cards | P1 | Ordered, authorised only | NOT STARTED | | | MEM-01 |
| LAN-02 | 4.8 | Milestones, including first meetings | P1 | Shown on timeline | NOT STARTED | | | |
| LAN-03 | 4.8 | Anniversary and birthday reminders | P1 | From confirmed dates | NOT STARTED | | | DAT-05 |
| LAN-04 | 4.8 | Old memory resurfacing | P2 | Respects preferences | IN PROGRESS | src/features/diary | Home page Look back; staging check 2026-11-30 | No setting to turn it off yet |
| LAN-05 | 4.8 | Date filtering, related entries, photos and media | P2 | Works with permissions | NOT STARTED | | | |
| FND-01 | 4.9 | Natural-language questions over authorised scope | P0 | Example questions answered | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |
| FND-02 | 4.9 | Semantic search with metadata filtering | P0 | pgvector plus filters | NOT STARTED | | | MEM-04 |
| FND-03 | 4.9 | Grounded answer with source entry, date, excerpt, people, relevance and link | P0 | All six shown | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Source, date, excerpt, link shown; people and relevance not yet |
| FND-04 | 4.9 | Never invent; say when nothing matches | P0 | No-match test passes | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |
| FND-05 | 4.9 | Find pictures from a memory | P2 | Returns source media | NOT STARTED | | | DRY-07 |
| DAT-01 | 4.10 | Extract birthdays, anniversaries, first meetings, milestones, events as candidates | P0 | Candidates, not facts | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Suggestions only; saving and reminders not built |
| DAT-02 | 4.10 | Confirm, reject, edit with source shown | P0 | State persists | IN PROGRESS | src/features/reminders | Suggestions are confirmed before saving and can be edited | Rejections are not remembered |
| DAT-03 | 4.10 | Schedule reminders | P1 | Fire at due time | IN PROGRESS | src/features/reminders | Due and overdue from the database; browser notification while open | No notification when the app is closed |
| DAT-04 | 4.10 | Reminder preferences | P1 | Honoured | NOT STARTED | | | |
| DAT-05 | 4.10 | Upcoming events view; link to source memories | P1 | Confirmed only | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| LIF-01 | 4.11 | Surface upcoming dates and relevant old memories | P1 | Source shown | IN PROGRESS | src/features/diary | Old memories only, with link; staging check 2026-11-30 | Upcoming dates need saved dates |
| LIF-02 | 4.11 | Suggest messages, activities, shared prompts | P2 | Optional and dismissible | NOT STARTED | | | AGT-06 |
| LIF-03 | 4.11 | No automatic message, invite or external action | P0 | No such path | NOT STARTED | | | |

## Companion, live connection, rituals, notifications

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| CMP-01 | 4.12 | Per-user animated companion, not a generic chat window | P1 | Own animated presence | NOT STARTED | | | Designs |
| CMP-02 | 4.12 | Customise appearance, colour, expressions, accessories, animation | P1 | Persisted and rendered | NOT STARTED | | | Designs |
| CMP-03 | 4.12 | Customise name, personality, communication style, interaction preferences | P1 | Changes behaviour | NOT STARTED | | | |
| CMP-04 | 4.12 | Voice, if supported | P2 | Optional | NOT STARTED | | | |
| CMP-05 | 4.12 | Writing help, organising, reflection, prompts | P0 | Uses only authorised content | IN PROGRESS | src/features/companion | Chat (pnpm test:ai 9/9, 2026-11-29) and writing help (unit tests, 2026-11-30) | Writing help has no real model answer yet; organising not built |
| CMP-06 | 4.12 | Discuss and find memories, summarise, manage dates, suggest actions | P1 | Routed to correct agent | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Chat only; writing help not separately tested |
| CMP-07 | 4.12 | Never claims to be human, fosters dependency, guilts, fakes knowledge or leaks others' data | P0 | Tests | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Chat only; writing help not separately tested |
| LIV-01 | 4.13 | Online status and last active, configurable | P2 | Can be disabled | NOT STARTED | | | Realtime |
| LIV-02 | 4.13 | Writing indicator in shared spaces only; never private typing | P2 | No private signal sent | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| LIV-03 | 4.13 | Realtime shared updates and new-entry notice; handles disconnect | P2 | Members only | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| LIV-04 | 4.13 | No emotion inference or engagement pressure | P0 | Review | IMPLEMENTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Not specifically exercised in a browser |
| RIT-01 | 4.14 | Daily and weekly questions, monthly reflections | P2 | Delivered on schedule | NOT STARTED | | | |
| RIT-02 | 4.14 | Personal and shared answers; memory from completed activity | P2 | Correct visibility | NOT STARTED | | | |
| RIT-03 | 4.14 | Optional reminders; control of participation | P2 | Can opt out | NOT STARTED | | | |
| NTF-01 | 4.15 | Notify invitations, shared activity, confirmed dates, resurfacing, reminders | P1 | Created for each type | IN PROGRESS | src/features/reminders | Reminder list and while-open notification only | No invitation, activity or push notifications |
| NTF-02 | 4.15 | Preferences and disable; no excess or manipulation | P1 | Honoured | NOT STARTED | | | |

## Stack and cloud

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| STK-01 | 5 | Next.js App Router, TypeScript, React, Tailwind, modular components | P0 | Production build passes | IN PROGRESS | src/app | pnpm check passed, Operation 6 | Feature components not built |
| STK-02 | 5 | Supabase PostgreSQL, Auth, Storage, Realtime, RLS, pgvector; no Firebase | P0 | In use | NOT STARTED | | | Supabase project |
| STK-03 | 5 | Gemini primary; ADK TypeScript preferred; verify packages and models | P0 | Verified by a real call | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Google SDK, not ADK; injection not specifically tested |
| STK-04 | 5 | Cloud Run for agent backend if compatible; Vercel for frontend | P1 | Deployed or reasoned alternative | NOT STARTED | | | Accounts |
| STK-05 | 5,19 | Modular monolith with separated layers | P0 | No business logic in UI | NOT STARTED | | | |
| STK-06 | 19 | No unnecessary dependencies or silent stack changes | P1 | Changes logged and approved | IN PROGRESS | DECISION_LOG | | |
| GCP-01 | 6 | Use project dearly-516209 consistently | P0 | CLI and config match | IN PROGRESS | .env.example | Live test calls HTTP 200, 2026-11-29 | Test calls use dearly-516209 |
| GCP-02 | 6 | Check auth, enabled APIs, Vertex AI API; enable only after billing confirmed | P0 | Recorded | IN PROGRESS | | Live test calls HTTP 200, 2026-11-29 | Vertex AI and Cloud Run APIs enabled; billing link not readable by API |
| GCP-03 | 6,17 | Redeem credits; verify billing account, linkage, billing path and attribution; keep evidence | P0 | Evidence recorded | BLOCKED | HACKATHON_SUBMISSION | | Owner reports billing connected; credits unverified |
| GCP-04 | 6,2.4 | No unexpected paid services or cost; never assume credits | P0 | No unapproved spend | IN PROGRESS | | | |

## Agents and AI workflows

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| AGT-01 | 7.1 | Orchestrator: routing, authorised context, output validation, failures, coherent response, tracking | P0 | Routing tests | NOT STARTED | | | Google Cloud |
| AGT-02 | 7 | Four distinct agents, each with own instructions, tools, permissions, schemas, validation, tests | P0 | Per-agent tests | IN PROGRESS | src/features/companion | test:ai 15/15 (real Gemini), 2026-11-29 | Two logical agents working; Understanding Cards and events not built |
| AGT-03 | 7.2 | Companion Agent | P0 | Meets §7.2 | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Chat only; writing help not separately tested |
| AGT-04 | 7.3 | Memory Agent: extract people, places, topics, events, dates; summarise; embed; retrieve; verify; keep source and scope | P0 | Meets §7.3 | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | No embeddings, extraction or run records yet |
| AGT-05 | 7.4 | Shared Understanding Agent, shared information only after backend check | P0 | Meets §7.4 | NOT STARTED | | | |
| AGT-06 | 7.5 | Life Events Agent; drafts only, no sending | P0 | Meets §7.5 | NOT STARTED | | | |
| AGT-07 | 7.6 | Each run: task id, input validation, context, tools, structured output, errors, status, logging, tests | P0 | agent_runs row per run | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | No embeddings, extraction or run records yet |
| AGT-08 | 7.6 | Permissions and persistence are deterministic code; model never decides access | P0 | Access resolved before model call | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |
| WFL-01 | 8A | Voice or text to approved entry, extraction, embeddings, storage with source and permissions, then grounded recall | P0 | All 13 steps and recall work | NOT STARTED | | | |
| WFL-02 | 8B | Shared card to permitted question; facts separated from suggestions; private diary never read | P0 | Two-account test | NOT STARTED | | | |
| WFL-03 | 8C | Candidate date, confirm or edit, reminder, resurfacing | P0 | End to end | NOT STARTED | | | |
| WFL-04 | 8D | Letter editing; original recoverable; private until user shares | P1 | End to end | NOT STARTED | | | |
| MEM-01 | 8A | Extract structured information from approved entries only | P0 | Unapproved never processed | NOT STARTED | | | A saved private entry counts as approved for its owner's companion; drafts do not (decision 28) |
| MEM-02 | 10 | Users edit and correct extracted memories | P1 | Corrections persist | NOT STARTED | | | |
| MEM-03 | 10 | Delete derived memories, embeddings and caches | P0 | SEC test 9 | NOT STARTED | | | |
| MEM-04 | 5,8A | Create and store embeddings | P0 | Vector stored with source | NOT STARTED | | | Dimension to confirm |

## Database

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| DB-01 | 9 | All listed tables or a justified alternative | P0 | Migrations cover every entity | IN PROGRESS | supabase/migrations | | 4 tables written |
| DB-02 | 9 | Per table: keys, fields, types, constraints, indexes, ownership, visibility, timestamps, deletion; documented before implementation | P0 | DATABASE_SCHEMA complete | IN PROGRESS | DATABASE_SCHEMA | | |
| DB-03 | 9 | UUIDs, created_at and updated_at, migrations in Git, no needless redundancy | P1 | Review | NOT STARTED | | | |
| DB-04 | 9 | Data boundaries: explicit owners and spaces; derived data and media inherit source access; candidates separate from confirmed; letter states; no secret leakage in logs | P0 | Constraints and tests | NOT STARTED | | | |

## Security and privacy

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| SEC-01 | 10 | Private diary readable only by owner and owner's processing | P0 | Tests 1, 7 | IN PROGRESS | supabase/migrations | test:rls 13/13, test:auth 10/10, 2026-11-29 | Agent processing not built |
| SEC-02 | 10 | Shared data only to authorised members | P0 | Tests 3-6 | NOT STARTED | | | |
| SEC-03 | 10,A | RLS on every sensitive table, tested with different users | P0 | Policy tests pass | IN PROGRESS | supabase/migrations | test:rls 13/13, test:auth 10/10, 2026-11-29 | 4 tables so far |
| SEC-04 | 10 | Permissions enforced server side before retrieval or model call; not frontend or prompts | P0 | Tests | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Google SDK, not ADK; injection not specifically tested |
| SEC-05 | 10,11,A | Secret key server only; independent identity and permission checks when used | P0 | Bundle contains no secret | NOT STARTED | | | |
| SEC-06 | 10 | Private buckets; validate type, size, MIME, owner, scope; signed URLs | P0 | Test 12 | IN PROGRESS | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Storage rules tested; upload screen not built; corrective migration pending |
| SEC-07 | 10 | Prompt-injection defence; entries are data | P0 | Injection tests | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Google SDK, not ADK; injection not specifically tested |
| SEC-08 | 10 | AI cannot change permissions, expose secrets, read unauthorised data, run SQL, send, invent or diagnose | P0 | Tool allow-lists and tests | IN PROGRESS | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Google SDK, not ADK; injection not specifically tested |
| SEC-09 | 10 | Data export | P1 | User downloads own data | NOT STARTED | | | Later by decision 27; not to be built now |
| SEC-10 | 10 | Data and account deletion | P1 | Cascades verified | NOT STARTED | | | |
| SEC-11 | 10 | Revoke shared access | P0 | Immediate | NOT STARTED | | | |
| SEC-12 | 10 | Input validation and rate limiting | P0 | Rejects bad and excess requests | NOT STARTED | | | |
| SEC-13 | 10 | Secure sessions, env protection, safe errors, least privilege, CORS, common web vulnerabilities | P0 | Security review | NOT STARTED | | | |
| SEC-14 | 10 | Audit logging | P1 | Sensitive actions recorded | NOT STARTED | | | |

## API, frontend, environment

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| API-01 | 11 | Modules for auth, profiles, companion, diary, entries, media, voice, spaces, invitations, shared journaling, cards, letters, extraction, retrieval, dates, reminders, notifications, orchestration | P0 | Each exists | NOT STARTED | | | |
| API-02 | 11 | Server-side privileged operations; validated schemas; consistent errors and status codes; documented contracts | P0 | Contracts match code | IN PROGRESS | API_CONTRACTS | | |
| UX-01 | 12 | Implement owner's designs faithfully; no independent redesign or new identity | P1 | Owner approves | IN PROGRESS | src/app/globals.css | | Interim palette proposed at owner's request; owner designs still to come |
| UX-02 | 12 | Responsive and mobile layouts | P1 | Phone and desktop checked | IN PROGRESS | src/app/diary | | Phone width not visually checked |
| UX-03 | 12 | Reusable components, design tokens, clear navigation | P1 | Review | IN PROGRESS | src/components | Shared navigation and tokens | |
| UX-04 | 12 | Loading, empty, error, success states and form validation | P1 | Each screen | IN PROGRESS | src/app/diary | App flow | Redesign pending |
| UX-05 | 12 | Accessibility, sensible animation, performance | P1 | Keyboard and contrast checks | NOT STARTED | | | |
| UX-06 | 12 | No dead buttons or mock data posing as real; label incomplete features | P0 | Audit | NOT STARTED | | | |
| ENV-01 | 15 | .env.example with only needed variables and current names | P0 | Matches code | IN PROGRESS | .env.example | | Code needed |
| ENV-02 | 15 | Explain each credential: why, where from, where to enter, how to verify, when needed; never ask in chat or invent | P0 | ENVIRONMENT_SETUP complete | IN PROGRESS | ENVIRONMENT_SETUP | | |

## Testing

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| TST-01 | 13 | User A cannot read B's private diary | P0 | Automated test | TESTED | supabase/tests/diary.rls.test.ts | test:rls 13/13, test:auth 10/10, 2026-11-29 | |
| TST-02 | 13 | A cannot read B's private letters | P0 | Automated test | NOT STARTED | | | |
| TST-03 | 13 | Members read authorised shared entries | P0 | Automated test | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| TST-04 | 13 | Non-members cannot access a space | P0 | Automated test | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| TST-05 | 13 | Revoked members lose access | P0 | Automated test | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| TST-06 | 13 | Cards visible only to authorised recipients | P0 | Automated test | NOT STARTED | | | |
| TST-07 | 13 | Private content never reaches another user's agent | P0 | Automated test | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |
| TST-08 | 13 | Retrieval cannot cross permissions | P0 | Automated test | TESTED | src/features/companion | test:ai 15/15 (real Gemini), 2026-11-29 | Keyword search |
| TST-09 | 13 | Deleting a source removes derived embeddings and caches | P0 | Automated test | NOT STARTED | | | |
| TST-10 | 13 | Unconfirmed dates cannot trigger reminders | P0 | Automated test | NOT STARTED | | | |
| TST-11 | 13 | AI letters not sent without explicit action | P0 | Automated test | NOT STARTED | | | |
| TST-12 | 13 | Uploads cannot bypass access control | P0 | Automated test | NOT STARTED | | | |
| TST-13 | 13 | Tests for utilities, components, routes, agent tools and schemas, database, permissions, realtime, auth, retrieval, dates, media | P1 | Suites run | NOT STARTED | | | |
| TST-14 | 13 | Failure cases: empty, invalid input, network, AI provider, missing env, expired session, duplicate, database, realtime drop | P1 | Covered | NOT STARTED | | | |
| TST-15 | 13 | Type check, lint, unit, integration, build, browser and permission checks per phase; never report unrun tests | P0 | Reported with output | NOT STARTED | | | |

## Documentation, deployment, hackathon

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| DOC-01 | 14 | PRODUCT_SPEC, SYSTEM_ARCHITECTURE, DATABASE_SCHEMA, AGENT_ARCHITECTURE, SECURITY_MODEL, API_CONTRACTS, TESTING_STRATEGY, IMPLEMENTATION_ROADMAP, DECISION_LOG, PROGRESS_LOG, ENVIRONMENT_SETUP, DEPLOYMENT_GUIDE, HACKATHON_SUBMISSION | P0 | All exist | IMPLEMENTED | docs/ | File existence check, Operation 5 | |
| DOC-02 | 14 | Documents describe actual implementation and are updated with changes | P0 | Planned versus built is marked | IN PROGRESS | docs/ | | |
| PHS-00 | 16 | Phase 0 inspection | P0 | Report delivered | TESTED | | Operation 0 | |
| PHS-01 | 16 | Phase 1 foundation | P0 | Related rows done | IN PROGRESS | | | |
| PHS-02 | 16 | Phase 2 core application | P0 | Real persistence and permissions | NOT STARTED | | | |
| PHS-03 | 16 | Phase 3 AI and memory | P0 | Related rows done | NOT STARTED | | | |
| PHS-04 | 16 | Phase 4 remaining capabilities | P2 | Related rows done | NOT STARTED | | | |
| PHS-05 | 16 | Phase 5 integration and polish, permission-safe demo data | P1 | Journeys tested | NOT STARTED | | | |
| DEP-01 | 16 | Deploy frontend to Vercel and backend to Cloud Run if required | P0 | Live URL works | NOT STARTED | | | Accounts, credits |
| DEP-02 | 16 | Verify env vars, migrations, auth and AI workflows live | P0 | Checked on live app | NOT STARTED | | | |
| HAK-01 | 16,17 | README, demo video, submission details by 2026-12-04 23:59 PKT | P0 | Submitted by owner | NOT STARTED | | | |
| HAK-02 | 17 | Primary demo: account, memory, companion help, approval, extraction, storage, embeddings, question, retrieval, source link | P0 | Runs reliably, no fake responses | NOT STARTED | | | |
| HAK-03 | 17 | Secondary demo: two accounts, shared diary, shared card used by agent, private diary inaccessible | P0 | Runs reliably | NOT STARTED | | | |

## Independent shared copies (approved addition, decision 9)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| CPY-01 | A | Original stays private and owned by its author | P0 | CPY-T5 | NOT STARTED | | | SPC-01, DRY-01 |
| CPY-02 | A | Share creates a separate entry in the chosen space, never synchronised | P0 | CPY-T1, T2 | NOT STARTED | | | |
| CPY-03 | A | Editing or deleting either version never changes the other | P0 | CPY-T1 to T4 | NOT STARTED | | | |
| CPY-04 | A | Owner manages both versions independently | P0 | Separate edit and delete actions work | NOT STARTED | | | See LFT rows |
| CPY-05 | A | Members access only the copy, under space permissions; never the original through it | P0 | CPY-T5, T7, T8, T11 | NOT STARTED | | | |
| CPY-06 | A | Explicit action and confirmation to share | P0 | CPY-T9 | NOT STARTED | | | |
| CPY-07 | A | Internal provenance (source ID, sharing metadata), not exposed to members, no access-granting relationship | P0 | CPY-T6 | NOT STARTED | | | |
| CPY-08 | A | Only approved content copied; no automatic private attachments or sensitive metadata | P0 | CPY-T9, T10 | NOT STARTED | | | |
| CPY-09 | A | Agents treat the two as separate records with separate permissions | P0 | CPY-T12 | NOT STARTED | | | AGT-08 |
| CPY-10 | A | Tests that edits, deletions and permission changes cannot expose or modify the other version | P0 | CPY-T1 to T12 pass | NOT STARTED | | | Supabase project, secret key |
| CPY-11 | A | PROJECT_GUIDE.md and related documents record the decision | P1 | Documents updated | IMPLEMENTED | docs/ | Operation 7 | |

## Account deletion, former members and letters (approved additions, decisions 10 to 12)

Edge cases and test definitions: [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md).

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| ACD-01 | A | Explicit choice to delete or anonymously retain shared contributions, both explained before confirmation | P0 | ACD-T1 | VERIFIED ON STAGING | | | |
| ACD-02 | A | Private diary, companion data and private media deleted | P0 | ACD-T2 | VERIFIED ON STAGING | | | |
| ACD-03 | A | Derived memories, embeddings, indexes and caches follow the choice and source permissions | P0 | ACD-T3, T5 | NOT STARTED | | | |
| ACD-04 | A | Retained contributions expose no private account information | P0 | ACD-T4 | VERIFIED ON STAGING | | | |
| ACD-05 | A | Secure, auditable, resumable deletion workflow | P0 | ACD-T7 to T10 | NOT STARTED | | | Secret key |
| ACD-06 | A | Ownership, sole-member, placeholder, letter and card edge cases | P1 | ACD-T5, T6 | NOT STARTED | | | OWN rows |
| LFT-01 | A | Former member may delete own contributions without regaining access | P0 | LFT-T1, T2, T8 | NOT STARTED | | | |
| LFT-02 | A | Cannot edit or delete others' contributions; narrow server operation verifying authorship | P0 | LFT-T3, T4, T6 | NOT STARTED | | | |
| LFT-03 | A | Attachments and derived records handled consistently | P0 | LFT-T5, T7 | NOT STARTED | | | |
| LTR-01 | A | Sender keeps a private original; sending makes an independent copy | P0 | LTR-T2, T4 | TESTED | src/features/letters | Local database tests (18) and simultaneous-send test; live permission tests 5/5; staging two-account browser journey 67/67 on 2026-12-02 | Attachments (LTR-03) and scheduled delivery not built; no automated test of the server-side confirmation check on its own |
| LTR-02 | A | Recipient cannot access private drafts or originals | P0 | LTR-T3, T5 | TESTED | src/features/letters | Local database tests (18) and simultaneous-send test; live permission tests 5/5; staging two-account browser journey 67/67 on 2026-12-02 | Attachments (LTR-03) and scheduled delivery not built; no automated test of the server-side confirmation check on its own |
| LTR-03 | A | Attachments copied independently | P1 | LTR-T6 | NOT STARTED | | | |
| LTR-04 | A | Explicit confirmation to send | P0 | LTR-T1, T7, T8 | TESTED | src/features/letters | Local database tests (18) and simultaneous-send test; live permission tests 5/5; staging two-account browser journey 67/67 on 2026-12-02 | Attachments (LTR-03) and scheduled delivery not built; no automated test of the server-side confirmation check on its own |

## Final defaults (approved additions, decisions 13 to 19)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| ACD-07 | A | Removed contributions show "This contribution was removed"; others' comments kept; deleted content never exposed | P0 | LFT-T6, ACD-T5 | VERIFIED ON STAGING | | | |
| ACD-08 | A | Understanding Cards deleted with the owner's account | P0 | ACD-T2 | VERIFIED ON STAGING | | | |
| OWN-01 | A | Owner asked to nominate a successor before deletion; otherwise eligible members invited | P0 | OWN-T1, T2 | NOT STARTED | | | |
| OWN-02 | A | No ownership transfer without consent | P0 | OWN-T3 to T5 | NOT STARTED | | | |
| OWN-03 | A | Safe closure when nobody accepts, preserving export of permitted data | P0 | OWN-T6 to T10 | NOT STARTED | | | No automatic deletion until export exists (decision 28) |
| LFT-04 | A | Removed members keep the narrow deletion right | P0 | LFT-T8 | NOT STARTED | | | |
| LTR-05 | A | Received letter copy survives the sender's account deletion in either choice; original deleted | P0 | LTR-T9 to T12, T15 | NOT STARTED | | | |
| LTR-06 | A | No edit or recall; copy kept after sender leaves | P0 | LTR-T13, T14 | TESTED | src/features/letters | Local database tests (18) and simultaneous-send test; live permission tests 5/5; staging two-account browser journey 67/67 on 2026-12-02 | Attachments (LTR-03) and scheduled delivery not built; no automated test of the server-side confirmation check on its own |
| LTR-07 | A | Send only to people sharing at least one space | P0 | LTR-T7, T14 | TESTED | src/features/letters | Local database tests (18) and simultaneous-send test; live permission tests 5/5; staging two-account browser journey 67/67 on 2026-12-02 | Attachments (LTR-03) and scheduled delivery not built; no automated test of the server-side confirmation check on its own |

## Simplified authentication (approved addition, decision 20)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| AUTH-16 | A | Email confirmation off only for development and demo, explicitly; never silently in production | P0 | Sign-up refused without the flag; page states it | TESTED | src/lib/auth/signup-policy.ts | pnpm test:auth 6/6, 2026-11-29; refusal unit tested | Production project must keep confirmation on |
| AUTH-17 | A | Password reset not presented as functional until delivery is configured and tested | P0 | No link; page 404; action refuses | TESTED | src/features/auth | pnpm test:auth 6/6, 2026-11-29 | |
| AUTH-18 | A | No custom SMTP or templates now; architecture stays ready for them | P1 | Confirm and callback routes retained | IMPLEMENTED | src/app/auth | Build | |

## Clarified vision: open book, memory intelligence, people and media (decision 23)

Design: [SHARED_BOOK_AND_MEMORY.md](SHARED_BOOK_AND_MEMORY.md). Earlier rows remain in force. BTW-01 and LIV-01 to LIV-03 are delivered largely through the open book; LIV-02 and LIV-03 rise to core priority.

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| BOOK-01 | A | Shared diary looks and behaves like an open book with two facing pages, not a chat or post list | P0 | Owner approves the screen; both see the same spread | IN PROGRESS | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Awaiting owner approval of the screen |
| BOOK-02 | A | Each person's typing appears live to the other, both at once | P0 | Two-browser test | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BOOK-03 | A | Separate authorship per page; only the author writes it | P0 | RLS and channel tests | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BOOK-04 | A | Presence and typing indicators only inside the open shared book; never private typing | P0 | No signal from private pages | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BOOK-05 | A | Autosave and draft recovery | P0 | Reload and crash keep text | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BOOK-06 | A | Simultaneous edits and network loss never overwrite or lose text | P0 | Disconnect, reorder and two-device tests | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BOOK-07 | A | Saved book history that can be revisited | P0 | Earlier spreads open in order | IMPLEMENTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Not specifically exercised in a browser |
| BOOK-08 | A | Photos, notes and other media on shared pages | P1 | Members only | IN PROGRESS | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Storage rules tested; upload screen not built; corrective migration pending |
| BOOK-09 | A | Optimised for two people; more participants possible later | P1 | Schema has no two-person limit | IMPLEMENTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Not specifically exercised in a browser |
| BOOK-10 | A | Removed members stop receiving live writing | P0 | Removal during a live session | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| MED-01 | A | Videos in private and shared memories | P2 | Private upload and playback | NOT STARTED | | | Storage limits |
| PPL-01 | A | Add or invite friends and family | P0 | Invitation by username accepted by the intended person; link invites later | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-02 | A | Several shared spaces and diaries, each with own members, content, memory index and permissions | P0 | No cross-space access | IN PROGRESS | supabase/migrations/20261129020000, src/features/people | Local Postgres tests, 2026-11-29 | Spaces and members; books and memory not built |
| RET-01 | A | Distinguish personal memories, shared memories and explicit copies | P0 | Separate scope and source | NOT STARTED | | | |
| RET-02 | A | Evidence from entries, book pages, photos and descriptions, dates, transcripts, people and places | P0 | Each source type retrievable | NOT STARTED | | | |
| RET-03 | A | Time and order questions: last year, first, last birthday, a given month | P0 | Example questions pass | NOT STARTED | | | |
| RET-04 | A | Answers include dates, excerpts and links to authorised originals; nothing invented | P0 | Citation check; no-match case | TESTED | src/features/companion | test:ai 15/15 (real Gemini), 2026-11-29 | Keyword search |
| RET-05 | A | Never another person's private diary through a shared space | P0 | Two-account test | TESTED | src/features/companion | test:ai 15/15 (real Gemini), 2026-11-29 | Keyword search |
| CMP-08 | A | Companion keeps conversation history; visual companion and backend agent are separate | P1 | History persists; avatar has no access of its own | NOT STARTED | | | |

## Open book refinements (decision 24)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| BOOK-11 | A | Spreads created manually at any time; daily ones only suggested, never created empty | P0 | No row without a user action | IMPLEMENTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | Not specifically exercised in a browser |
| BOOK-12 | A | Past pages editable, with edited indicator and revision history | P0 | Edited indicator; both participants see revisions | IN PROGRESS | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | History kept per session; filled history view not browser tested |
| BOOK-13 | A | Pause live sharing; drafts safe; both see paused state | P0 | Nothing delivered while paused; draft survives reload | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| BOOK-14 | A | Live updates are durably saved; refresh or reconnect loses no saved writing | P0 | Kill and reload tests | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | |
| RET-06 | A | Add to memories is explicit and reversible; removal excludes content from retrieval | P0 | Revoked content never returned | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29; test:ai 15/15 (real Gemini), 2026-11-29 | |
| UX-07 | A | Keepsake design: ivory paper, muted plum, dusty rose, serif, texture, two-page layout | P0 | Owner approves | IN PROGRESS | src/app | Screens built from the mock-up | Book screen not built |

## Username invitations and redesign (decision 25)

Designs: [USERNAME_INVITATIONS.md](USERNAME_INVITATIONS.md), [UI_DIRECTION.md](UI_DIRECTION.md).

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| PPL-03 | A | Every user has a unique, validated username | P0 | INV-T1 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-04 | A | Search by username shows only appropriate profile information; no private data | P0 | INV-T2, T3 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-05 | A | Send a shared-space invitation; only authorised members | P0 | INV-T5 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-06 | A | Recipient sees pending invitations in Dearly and can accept or decline | P0 | INV-T7 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-07 | A | Membership only after server-validated acceptance; then book access by permission | P0 | INV-T6, T8 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-08 | A | View pending, accepted and declined invitations | P0 | Lists match database | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-09 | A | No duplicate or self invitations | P0 | INV-T4 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-10 | A | Expired, revoked and accepted invitations handled; RLS and tests | P0 | INV-T9 to T12 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| UX-08 | A | Proper redesign across authentication, home, My Diary, Our Diary, People and companion, per UI_DIRECTION | P0 | Owner approves; responsive | IN PROGRESS | src/app | Auth, home, diary, People, space pages | Our Diary and companion not built |
| UX-09 | A | Avoid template dashboards, excess rounded cards, random gradients, needless decoration, inconsistency and dead buttons | P0 | Design review | NOT STARTED | | | Design approval |


## Invitation history and consent (decision 26)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| PPL-11 | A | Only the space creator invites in the MVP | P0 | INV-T5 | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| PPL-12 | A | Configurable member invitation permissions | P2 | Creator can allow members | NOT STARTED | | | |
| PPL-13 | A | Creator explicitly chooses history access before sending; default none; clearly stated | P0 | HIS-T1 to T4 | TESTED | src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | Default and storage tested; page restriction comes with the book |
| BOOK-15 | A | Participants see shared history with authorship and revision records, within their access | P0 | HIS-T5 | IN PROGRESS | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29 | History kept per session; filled history view not browser tested |
| RET-07 | A | Retrieval honours history access | P0 | HIS-T6 | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29; test:ai 15/15 (real Gemini), 2026-11-29 | |
| RET-08 | A | Editing a remembered page requires the author to update memory permission | P0 | Old and new text not retrievable until updated | TESTED | src/features/book | test:book 28/28, test:rls 35 (1 skipped), 2026-11-29; test:ai 15/15 (real Gemini), 2026-11-29 | |

Tiers: see [SCOPE.md](SCOPE.md).

## Approved additions (decision 27)

Separate new requirements; they replace none of the 267.

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| REM-01 | A | Recurring reminders | P1 | Repeats on schedule across time zones; stoppable | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| REM-02 | A | Link reminders to originating diary entries | P1 | Link opens the entry; visible only to those who may read it | IMPLEMENTED | src/features/reminders | Local database tests 2026-12-02: deleted with its entry, kept only if detached | Migration 20261201000000 not applied; no browser or live test |
| DRY-14 | A | Link diary entries to people | P1 | Add, remove and filter by person; private to the owner | NOT STARTED | | | |
| REM-03 | A | Automatic date recognition and reminder suggestions | P1 | Suggestions only; consent rules respected | IN PROGRESS | src/features/companion | Find dates and agent proposals; scripted-model tests | No real model run on staging; migration not applied |
| REM-04 | A | Manual date-discovery action (Find dates) | P1 | Runs on request for the chosen entry | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |
| REM-05 | A | User approval before creating inferred reminders | P0 | No reminder or date saved without confirmation | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| REM-06 | A | Better event and milestone management | P1 | Create, edit, delete, list upcoming and past | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |

## Additions from the audit and final decisions (decision 28)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| REM-07 | A | Complete reminders | P1 | Completed state persists; no further alerts | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| REM-08 | A | Edit reminders | P1 | Changes apply to later occurrences | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| REM-09 | A | Delete reminders | P1 | Removed, including future repeats | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| REM-10 | A | Prevent duplicate reminders | P1 | Same event cannot be added twice | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| REM-11 | A | Create reminders on request in conversation | P1 | Confirmed before saving | IN PROGRESS | src/features/companion | propose_reminder tool; scripted-model tests 2026-12-01 | Never run with a real model; migration not applied |
| REM-12 | A | Shared reminders | P1 | Members of the space only; history rules apply | IMPLEMENTED | src/features/reminders | Local database and unit tests 2026-12-01 | Migration 20261201000000 not applied; no browser or live test |
| DRY-15 | A | Locations on diary entries | P1 | Add, remove and filter; private | NOT STARTED | | | DRY-01 |
| DRY-16 | A | Categories for entries | P2 | Assign and filter, separate from tags | NOT STARTED | | | DRY-01 |
| DRY-17 | A | Suggested tags and organisation | P2 | Suggestions only, applied on approval | NOT STARTED | | | CMP-10 |
| CMP-09 | A | Spoken conversation with the companion | P1 | Voice in and a typed or spoken reply | NOT STARTED | | | VOX-03 |
| CMP-10 | A | Personal companion uses the user's own saved diary entries without Add to memories | P0 | Own entries only; drafts excluded; deleted entries excluded | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |
| BOOK-16 | A | Shared Memory Agent helps with shared diary writing | P2 | Suggests only; never writes a page | IN PROGRESS | src/features/companion | Own-page suggestions, never writes the page; unit tests 2026-11-30 | No real model answer yet (billing off) |
| RET-09 | A | Rediscovery of shared memories | P2 | Only consented content the member may read | NOT STARTED | | | RET-06 |
| UND-07 | A | AI-generated questions and prompts that help people understand each other | P1 | Optional; no profiling; uses no private diary of another person | IMPLEMENTED | src/features/understanding | Suggested questions send only the kind's name; unit tests with a stand-in model | Migration 20261203010000 not applied; no browser or live test yet |
| SEC-15 | A | Privacy settings screen | P2 | Shows and changes sharing and AI consent | NOT STARTED | | | RET-06 |
| OWN-04 | A | Shared-space content is preserved, not deleted automatically, until an export and closure process exists | P0 | No automatic deletion path | NOT STARTED | | | SEC-09, OWN-01 |
| OWN-05 | A | Ownership is never transferred silently or left undefined | P0 | Ownerless space has a defined read-only state | TESTED | supabase/migrations, src/features/people | pnpm test:rls 26/26, test:auth 15/15, 2026-11-29 | |
| DEP-03 | A | Close public sign-up on the demo while account deletion is unavailable | P0 | Direct API sign-up refused | NOT STARTED | | | DEP-01 |
| SEC-16 | A | Clear privacy notice that the Personal AI Companion can access the private diary, shown before the user enables it; companion off until enabled | P0 | Notice precedes an explicit enable action; no diary processing before it | TESTED | src/features/companion | pnpm test:ai 9/9 (real Gemini), 2026-11-29 | Personal companion |

## Upcoming Events (approved addition, decision 38)

| ID | § | Requirement | Pri | Acceptance criteria | Status | Modules | Evidence | Depends / blocker |
|---|---|---|---|---|---|---|---|---|
| EVT-01 | A | Personal upcoming events in chronological order | P0 | Own events only, repeats expanded, today first | IMPLEMENTED | src/features/events, src/app/events | Local database and unit tests 2026-12-02 | Migration 20261202010000 not applied; no browser test |
| EVT-02 | A | Create, edit and delete events with title, description, date, time, location and category | P0 | All fields kept; birthdays, anniversaries, exams, deadlines, appointments, plans | IMPLEMENTED | src/features/events | Local database tests | Migration not applied |
| EVT-03 | A | Past events; filter by category, whose, and date (agenda, calendar month) | P1 | Past listed; filters work | IMPLEMENTED | src/app/events | Local database and unit tests | Migration not applied |
| EVT-04 | A | Open the diary memory an event came from | P1 | Link opens the entry; deleted with it unless detached | IMPLEMENTED | src/features/events | Local database tests | Migration not applied |
| EVT-05 | A | Shared events: members only, creator shown, membership, history and consent rules | P0 | Outsiders, removed members and members without history see nothing; private events never shown | IMPLEMENTED | src/features/events | Local database tests | Migration not applied; no live test yet |
| EVT-06 | A | AI event recognition by both agents: explicit or inferred, source shown, confirm before saving, no duplicates, never invented | P0 | Suggestion only; unclear date asks | IN PROGRESS | src/features/companion | Scripted-model unit tests | No real model run; billing off or test key not added |
| EVT-07 | A | Events, reminders and milestones are separate; an event can have reminders only with confirmation | P0 | Own tables; reminders added on request | IN PROGRESS | src/features/events | Local database tests | Milestones not built (EVT-10) |
| EVT-08 | A | Home screen: next events, today, soon, birthdays and anniversaries, shared distinct, agenda and calendar, empty state | P0 | Visible on the home page and /events | IMPLEMENTED | src/app/dashboard, src/app/events | Type check, build; no browser test yet | Migration not applied |
| EVT-09 | A | Every source of an event or reminder kept; withdrawing any source stops AI use; deleting any source page deletes it | P0 | Several pages per item | IMPLEMENTED | supabase/migrations | Local database and unit tests | Migration not applied |
| EVT-10 | A | Milestones as their own concept, optionally linked to an event | P1 | Separate from events and reminders | NOT STARTED | | | Needs a migration |
