# Release readiness (2026-12-03)

Deployed app code: commit `2e441a3` on https://dearly-staging-murex.vercel.app (redeployed once after setting `ALLOW_UNCONFIRMED_SIGNUPS=true`; later commits change only tests and documents).

## Evidence

| Check | Passed | Failed | Skipped |
|---|---|---|---|
| Full staging journey (`scripts/staging-check.mjs`), final deployment | 134 | 0 | 0 |
| Release browser check (`scripts/release-check.mjs`) | 44 | 0 | 0 |
| Shared book, two real browsers (`scripts/two-browser-book-test.mjs`) | 28 | 0 | 0 |
| Security audit (`scripts/security-audit.mjs`) | 41 | 0 | 0 |
| Live permission suite, one file at a time | 66 | 0 | 1 (obsolete direct-upload rule) |
| Local database suite, one file at a time | 186 | 0 | 0 |
| Unit tests | 152 | 0 | 1 (art preview, run on demand) |

The earlier sign-up failure is resolved. Cause: the app refuses sign-up when email confirmation is off unless `ALLOW_UNCONFIRMED_SIGNUPS=true`.

Failures met on the way, and what they were: three release-check failures were test mistakes (the companion's 90-second pacing, a random-number override that had not taken effect, a cross-origin fetch). Live-suite failures under parallel load were Supabase's sign-in rate limit; the suite now runs one file at a time. Local-suite failures were this machine running out of memory.

## Genuinely complete (verified on staging)
Private diary; shared spaces and invitations; shared book with live two-person writing (history access verified by live tests, not in a browser); Understanding Cards; letters (text); events and reminders; account and space deletion; diary photos; milestones as events; Memory Lane (own entries, events, milestones); companion creator and living companion; sign-up without email.

## Broken
No known failing behaviour in the verified paths.

## Unsafe or risky
1. Anyone can register with any email address, including one they do not own. No CAPTCHA. Password reset is off, so a forgotten password locks the account.
2. Application rate limits are held in memory per server instance, so they reset and are not shared. Supabase's own sign-in limit applies per IP.
3. A photo link is a bearer link: whoever has it can open the photo for 10 minutes.
4. Deleted photos leave Storage at removal time; those removed by entry or account deletion wait for the daily job (up to 24 hours).
5. The daily job works when called with its secret. A *scheduled* run has not been observed, and its registration was not confirmed from the command line. Check Vercel → Settings → Cron Jobs.
6. Vercel Hobby keeps no runtime logs, so server logs could not be audited for leaks and errors cannot be monitored.
7. AI works only for two synthetic test accounts (free Gemini tier). Real users get no AI. Vertex needs billing.
8. Supabase Free: limited backups, 1 GB storage, and projects pause after about a week of inactivity. Check before any demonstration.
9. A server secret key is now deployed. It is used in three server files only and was not found in any page, script or Git history.

## Not tested
Real phones and Safari (phone tests use an emulated viewport); accessibility with a screen reader; load or large-data behaviour; the shared agent refusing a non-test account (only the personal agent path); whether the corner companion covers controls on a small phone.

## Product gaps
| Item | Status | Detail |
|---|---|---|
| Voice recording | Missing | Upload path exists now; transcription needs AI that real content may use (billing) |
| Video attachments | Missing | Host limits a request to 4.5 MB, so it needs signed direct upload |
| Shared diary photos | Partially implemented | Tables, permissions, bucket and deletion queue exist; no upload or display |
| Photos in letters | Missing | Sent copies need their own file copies |
| Photos in Memory Lane | Missing | |
| Semantic search and embeddings | Blocked | Embedding real entries needs Vertex (billing); the free tier may not receive real content |
| Shared prompts and rituals | Missing | No blocker |
| Online presence and last active | Partially implemented | Typing and live updates work; no online or last-active status |
| Scheduled letters | Missing | Needs a scheduler (free `pg_cron`) |
| Password recovery | Partially implemented / blocked | Recovery links verified; the request form is off until email delivery exists |
| Milestone-to-memory links | Partially implemented | The database can link events to entries and pages; no screen to link or show them on a milestone |
| Companion voice, unlock history | Missing | |

## Next, in dependency order
1. Decisions (yours): an email sender for reset and confirmation; billing for Vertex or keep AI test-only.
2. Safety before inviting strangers: email confirmation or CAPTCHA, durable rate limits, confirm the scheduled cleanup ran.
3. Shared diary photos (reuses the diary upload path), then photos in Memory Lane.
4. Milestone-to-memory linking and resurfacing.
5. Presence, then notifications.
6. Rituals and prompts.
7. Scheduled letters, then letter attachments.
8. Voice, then video.
9. Semantic search (depends on decision 1).
10. Full visual experience pass (covers, page turns, envelopes) with real-device testing.
