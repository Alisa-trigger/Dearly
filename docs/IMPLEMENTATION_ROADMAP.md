# Implementation roadmap

Start 2026-11-29. Submission closes 2026-12-04 23:59 PKT. Dates are targets, not guarantees. The full requirement set is unchanged; anything unfinished is reported, not dropped.

| Target | Work | Exit check |
|---|---|---|
| 29-30 Nov | Next.js setup; Supabase clients; migrations and RLS; **authentication**: register, verify, login, reset, logout, protected routes, profile trigger, Google OAuth wiring | Auth and RLS tests pass |
| 30 Nov-1 Dec | Onboarding, companion profile, diary, images, spaces, invitations, shared entries, cards, letters | Two-account journeys work |
| 1-2 Dec | ADK trial first, then orchestrator, four agents, extraction, embeddings, memory finder | Primary and secondary demos work |
| 2-3 Dec | Voice, Memory Lane, dates, reminders, prompts, realtime, notifications, companion customisation | Requirements audit updated |
| 3 Dec | Polish, security review, deployment | Live app verified |
| 4 Dec | Demo video and submission, with buffer | Submitted |

Letter copies are built with letters. Nullable author columns go into the first shared-space migration. Account deletion and former-member deletion are built once the content they remove exists, before deployment. None of them block authentication.

## Revised order (proposed 2026-11-29, awaiting approval)

The open book is a core feature, so the table above is superseded by the build order in [SHARED_BOOK_AND_MEMORY.md](SHARED_BOOK_AND_MEMORY.md) once approved.

## Authentication steps

1. Clients, `proxy.ts`, `requireUser()`.
2. Profiles migration, signup trigger, RLS.
3. Register, verify, login, logout.
4. Password reset: code kept, disabled until email delivery exists.
5. Google callback and button, hidden until configured (deferred).
6. Permission tests.

## Risks

| Risk | Response |
|---|---|
| Scope exceeds time | Build P0 rows first; report the rest honestly |
| Supabase project or keys late | Continue code and migrations; integration stays unverified |
| Event credits late | Build without paid calls; verify billing before use |
| ADK or Node mismatch | Trial early; upgrade Node |
| 3.9 GB RAM | Close other apps; run checks one at a time |
| Email rate limit | Configure custom SMTP before demo |
| Designs not provided | Plain functional UI until they arrive |

## Current roadmap

The tables above are historical. The current order is in [audit/AUDIT_REPORT.md](audit/AUDIT_REPORT.md), section 6.
