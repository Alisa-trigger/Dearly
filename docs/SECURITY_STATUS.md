# Security status

Design: [SECURITY_MODEL.md](SECURITY_MODEL.md). This page records what holds now. Last updated 2026-11-30. Phase 2 (systematic hardening) has not started.

## In place

- Row Level Security on every table; writes to shared books only through checked functions.
- No browser can write or delete stored files (migration `20261130020000`).
- Registration closed in Supabase and in the app.
- Supabase secret key not deployed. No Google key file: workload identity federation with a service account that holds only the Vertex AI user role.
- Headers: no-index, no framing, no content sniffing, same-origin referrer, HSTS from Vercel.
- AI: server-side only, fixed tool list, input limits, checked output and sources, consent asked again when data use changes (version 2).

- Reminders (migration not yet applied): writes only through checked functions; shared ones follow history access; agents can read and propose, never save. After "Add to memories" is withdrawn, a saved reminder stays for members but the Shared Agent no longer reads it.
- A reminder is deleted with its source entry or page unless detached first; the entry's delete screen says how many go with it.
- Limit: a reminder keeps one source page, so words combined from several pages are traced only to that one.
- Gemini free tier: off by default; server refuses unless every account involved is a listed test account.

## Open

| Risk | Note |
|---|---|
| No account deletion | Registration stays closed until it exists |
| No automatic backups; staging holds real data | Manual backup script; it omits book tables |
| No content security policy | Phase 2 |
| No email verification or password reset | Accounts are made by the owner |
| AI rate limits are per server instance | Set a Google budget alert before enabling billing |
| Media cleanup not running | Removed files would stay stored (none exist yet) |
| A removed member may get a cached copy of a file already downloaded | Documented limitation |
| Developer machine holds Google Cloud and Vercel sign-ins | Sign out if the machine is shared |

- Letters (migration not yet applied): the recipient reads only through functions that never return the sender's id; sent originals are locked; sending needs a confirmation the server checks, and repeats send once.

- Understanding Cards (migration not yet applied): private by default; shared only by an explicit act with one person or space; recipients read through functions that never return the owner's id; revoking ends access on the next read; the Shared Agent reads only cards shared with its space and the agent cites only cards a tool returned.