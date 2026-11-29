# Testing strategy

**Implementation state: unit, local-Postgres, permission and app-flow tests exist for authentication and the private diary.**

| Level | Tool (planned) | Covers |
|---|---|---|
| Types and lint | `tsc --noEmit`, ESLint | All code |
| Unit and component | Vitest, Testing Library | Utilities, schemas, components, agent tools |
| Permission and integration | Vitest against the hosted development project | RLS, storage, auth, retrieval, realtime, using separate real test users |
| Agent | Vitest with a stubbed model for routing and validation; a few live checks | Agent output and tool limits |
| Build | `next build` (does not run lint in Next.js 16, so lint runs separately) | Production |
| Browser | Manual journey checklist, Playwright if time allows | Demo journeys, mobile |

Stubbed model tests are never presented as proof that AI works.

## Security scenarios

TST-01 to TST-12 in the traceability file, run with users A, B and a non-member.

## Independent copy tests (to be written with the shared diary migrations)

Owner A, member B, non-member C.

| ID | Check |
|---|---|
| CPY-T1 | Editing the original leaves the copy unchanged |
| CPY-T2 | Editing the copy leaves the original unchanged |
| CPY-T3 | Deleting the original leaves the copy, its files and its memories |
| CPY-T4 | Deleting the copy leaves the original, its files and its memories |
| CPY-T5 | B and C cannot read the original, its media or its memories, even knowing its ID |
| CPY-T6 | B cannot read provenance or see the original ID in any response |
| CPY-T7 | Removing B or deleting the space changes nothing about the original |
| CPY-T8 | Changing permissions on one side never grants access to the other |
| CPY-T9 | Nothing is shared without confirmation; unselected media and private fields are not copied |
| CPY-T10 | Copied files have separate paths and no location metadata |
| CPY-T11 | A cannot share B's entry, or share into a space A is not in |
| CPY-T12 | Agent context for a shared task contains the copy only |

## Deletion and letter tests (to be written with those migrations)

ACD-T1 to T10, LFT-T1 to T8, LTR-T1 to T15 and OWN-T1 to T10 in [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md). Deletion tests use disposable test accounts only.

## Authentication tests

| Command | Covers | State |
|---|---|---|
| `pnpm test` | Input validation, redirects, route rules, sign-up policy | Run |
| `pnpm test:rls` | Profile trigger and RLS with two users | 6/6 passed 2026-11-29 |
| `pnpm test:auth` | Register, session, logout, login, reset hidden, through the app's forms | 6/6 passed 2026-11-29 |

Email verification and password reset are not tested while they are deferred.

## Invitation tests

INV-T1 to T12 in [USERNAME_INVITATIONS.md](USERNAME_INVITATIONS.md), written with that migration.

## Simultaneous requests

`pnpm test:concurrency` runs several connections against a temporary real Postgres (`embedded-postgres`, test only). 4/4 passed 2026-11-29.

## Order

Authentication and RLS tests pass **before** diary and agent features are built on them (AUTH-10).

## Failure cases

Empty states, invalid input, network and AI failures, missing environment variables, expired sessions, duplicate requests, database errors and realtime disconnects.

## Gate before each commit

Type check, lint, relevant tests and, at milestones, a production build. Results are reported as run.
