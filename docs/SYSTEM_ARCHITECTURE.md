# System architecture

**Implementation state: web app, Supabase Auth and the private diary exist. The agent service, storage and realtime are not built.**

## Shape

One repository, one modular application, plus one agent runtime.

```
Browser
  |
  v
Next.js 16 (App Router) on Vercel ----> Supabase
  |  proxy.ts, Server Components,        Auth, PostgreSQL + RLS + pgvector,
  |  Server Actions, Route Handlers      Storage, Realtime
  |                                            ^
  | user's access token                        | same user token
  v                                            |
Agent service on Cloud Run (ADK, TypeScript) --+
  |
  v
Gemini through Vertex AI (project dearly-516209)
```

The agent service is a proposal (decision 8). It keeps Google credentials off Vercel. It queries Supabase **as the requesting user**, so Row Level Security (RLS) still applies. ADK compatibility must be proven first.

## Planned layout

```
src/app/                routes
src/components/         reusable UI
src/features/<module>/  business logic, schemas, data access per module
src/lib/supabase/       browser, server and proxy clients
src/proxy.ts            session refresh and redirects
agent/                  orchestrator, agents, tools
supabase/migrations/    SQL migrations
supabase/tests/         permission tests
```

Modules: auth, profiles, companion, diary, media, voice, spaces, invitations, shared journaling, cards, letters, memory, dates, reminders, notifications, orchestration. UI components hold no business logic.

## Authentication (Supabase Auth)

Packages: `@supabase/ssr` and `@supabase/supabase-js`. Sessions live in cookies.

| Piece | Role |
|---|---|
| `lib/supabase/client.ts` | Browser client, publishable key |
| `lib/supabase/server.ts` | Per-request server client, reads cookies |
| `src/proxy.ts` | Refreshes the session with `getClaims()`, redirects signed-out users |
| `requireUser()` | Server-side check used by every protected page, action and route |
| `app/auth/confirm/route.ts` | Email verification and recovery links (`token_hash`, `verifyOtp`) |
| `app/auth/callback/route.ts` | Google OAuth code exchange |

Flows:

- **Register:** `signUp`, email link, `/auth/confirm`, onboarding. A database trigger creates the profile.
- **Login:** `signInWithPassword`.
- **Reset:** `resetPasswordForEmail`, email link, `/auth/confirm`, update-password page, `updateUser`.
- **Google:** `signInWithOAuth`, `/auth/callback`, `exchangeCodeForSession`. The button stays hidden until credentials are configured.
- **Logout:** `signOut` on the server.

Rules:

- The proxy is a convenience, not the security boundary. Each server operation checks the user, and RLS checks every row.
- Never authorise from `getSession()` on the server, or from user-editable metadata.
- Redirect targets taken from a URL must be same-site relative paths.
- Account deletion and similar actions confirm the user with `getUser()`.

The default Supabase email sender is heavily rate limited (2 per hour according to current docs), so custom SMTP is needed before a public demo with new sign-ups.

## Sharing an entry (approved, decision 9)

1. The user chooses Share, picks a space, previews exactly what will be copied and confirms.
2. The server reads the original as that user, so RLS proves ownership.
3. Selected files are copied to new shared storage objects.
4. A database function creates the copy and its private provenance record together. If it fails, copied files are removed.

The result is an independent record. There is no synchronisation.

## Request rules

- Reads and writes use the user's own session wherever possible.
- The secret key is server only, used for narrow jobs such as scheduled reminders and account deletion, each with its own permission check.
- Every input is validated with a schema at the server boundary.
