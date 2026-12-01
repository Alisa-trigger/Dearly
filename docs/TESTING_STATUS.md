# Testing status

How testing is organised: [TESTING_STRATEGY.md](TESTING_STRATEGY.md). Latest results only.

| Suite | Command | Result | When |
|---|---|---|---|
| Unit | `pnpm test:unit` | 79 passed | 2026-12-01 |
| Local database, applied and proposed | `pnpm test` | applied 70 passed, proposed 70 passed (no migration is pending, so both load the same schema) | 2026-11-30 |
| Type check, lint, production build | | passed | 2026-11-30 |
| Live permissions (temporary accounts) | `pnpm test:rls` | 40 passed, 1 skipped (superseded upload rule) | 2026-11-30 |
| Live two-account book | `scripts/two-browser-book-test.mjs` with `APP_URL` | 28 of 28 | 2026-11-30 |
| Live end to end | `scripts/staging-check.mjs` with `APP_URL` | 29 passed, 6 failed | 2026-11-30 |
| Real model | `pnpm test:ai` | not run since 2026-11-29; billing is off | |

The 6 live failures are all AI answers: Google returns `BILLING_DISABLED`. They are not counted as passing.

Not verified: any real model answer on staging, writing help output, real phones, password reset, email or Google sign-in.
