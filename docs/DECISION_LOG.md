# Decision log

| # | Date | Decision | Alternatives | Reason |
|---|---|---|---|---|
| 1 | 2026-11-29 | Supabase for database, authentication, storage and realtime | Firebase, Clerk, Auth0 | Product owner requirement; one platform, and Row Level Security uses the same user identity |
| 2 | 2026-11-29 | Manual commits and pushes to `main` after verified milestones; auto-push watcher off | Push on every file save | Keeps history meaningful and avoids publishing broken or secret content |
| 3 | 2026-11-29 | pnpm | npm, bun | Already installed; saves disk space |
| 4 | 2026-11-29 | Hosted Supabase development project | Local Supabase | Docker not found, and the machine has 3.9 GB RAM |
