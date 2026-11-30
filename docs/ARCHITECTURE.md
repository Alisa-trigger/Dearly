# Current architecture

What is built and running. Longer background: [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [AGENT_ARCHITECTURE.md](AGENT_ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## Parts

| Part | What it does |
|---|---|
| Next.js 16 on Vercel (project `dearly-staging`) | Pages, server actions, session refresh in `src/proxy.ts` |
| Supabase Auth | Email and password sign-in. Registration closed |
| Supabase PostgreSQL | Data, Row Level Security, checked functions |
| Supabase Realtime | Live pages in Our Diary, filtered by Row Level Security |
| Supabase Storage | Private bucket `book-media`. No upload path yet |
| Vertex AI, `gemini-3.8-flash`, location `us` | Reached with `@google/genai`; keyless sign-in from Vercel by workload identity federation |

## Rules that hold everywhere

- Server code and database policies decide every permission. The model never does.
- The running app uses only the signed-in user's own database access. The Supabase secret key is not deployed.
- Personal Agent: reads only the asker's diary. Shared Memory Agent: reads only `list_shared_memories` for one space (consented, current, permitted pages).
- Writing help reads no memories: it sends only the text in front of the writer.
- A source shown to a person must have been returned by a tool in that conversation.

## Not built

Media upload, cleanup worker, reminders, voice, letters, Understanding Cards, semantic search, account deletion.
