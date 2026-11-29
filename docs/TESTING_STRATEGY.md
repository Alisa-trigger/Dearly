# Testing strategy

**Implementation state: no tests exist yet.**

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

## Order

Authentication and RLS tests pass **before** diary and agent features are built on them (AUTH-10).

## Failure cases

Empty states, invalid input, network and AI failures, missing environment variables, expired sessions, duplicate requests, database errors and realtime disconnects.

## Gate before each commit

Type check, lint, relevant tests and, at milestones, a production build. Results are reported as run.
