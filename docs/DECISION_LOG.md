# Decision log

| # | Date | Decision | Alternatives | Reason |
|---|---|---|---|---|
| 1 | 2026-11-29 | Supabase for database, authentication, storage and realtime | Firebase, Clerk, Auth0 | Product owner requirement; one platform, and Row Level Security uses the same user identity |
| 2 | 2026-11-29 | Manual commits and pushes to `main` after verified milestones; auto-push watcher off | Push on every file save | Keeps history meaningful and avoids publishing broken or secret content |
| 3 | 2026-11-29 | pnpm | npm, bun | Already installed; saves disk space |
| 4 | 2026-11-29 | Hosted Supabase development project | Local Supabase | Docker not found, and the machine has 3.9 GB RAM |
| 5 | 2026-11-29 | Supabase Auth with `@supabase/ssr`, `proxy.ts` and `getClaims()` | Client-only auth, `getSession()` on server | Current official guidance for Next.js 16 |
| 6 | 2026-11-29 | Private entries and shared entries in separate tables; sharing copies | One table with a visibility flag | A policy mistake cannot expose private rows. Cost: later private edits do not update the shared copy |
| 7 | 2026-11-29 | Memory search through a `security invoker` function | Search with the secret key and filter in code | RLS enforces scope |
| 8 | 2026-11-29 | Proposed: ADK agent service on Cloud Run, called with the user's token | ADK inside Next.js on Vercel | Keeps Google credentials off Vercel. To be confirmed by an ADK trial |
