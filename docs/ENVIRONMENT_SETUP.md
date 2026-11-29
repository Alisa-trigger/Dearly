# Environment setup

**State: Supabase is configured; Google model test calls succeed; credits unverified (see GOOGLE_CLOUD_CHECKLIST.md). Never paste secrets into chat or commit them.**

## Variables (`.env.local`, copied from `.env.example`)

| Variable | Why | Where to get it | Needed |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project address | Supabase > Project Settings | Before integration testing |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and user requests | Project Settings > API Keys | Before integration testing |
| `SUPABASE_SECRET_KEY` | Narrow server jobs | Same page | Before integration testing |
| `NEXT_PUBLIC_SITE_URL` | Auth redirect links | `http://localhost:3000`, later the Vercel address | Now has a default |
| `ALLOW_UNCONFIRMED_SIGNUPS` | Demo sign-up without email | `true` in development only | Now, for the demo |
| `NEXT_PUBLIC_PASSWORD_RESET_ENABLED` | Shows password reset | Leave `false` | Later |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Shows the Google button | `true` after Google setup | Optional |
| `GOOGLE_CLOUD_PROJECT` | Project ID | `dearly-516209` | Before AI testing |
| `GOOGLE_CLOUD_LOCATION` | Model location | `us` | Before AI work |
| `GOOGLE_CLOUD_EMBEDDING_LOCATION` | Embedding region | `us-central1` | Before AI work |
| `GOOGLE_GENAI_USE_ENTERPRISE` | Use Vertex AI, per ADK docs | `true` | Before AI testing |

The database password is typed into the terminal when applying migrations and is not stored here.

## Apply the database migration

In Supabase, open SQL Editor, paste the whole of `supabase/migrations/20261129000000_profiles.sql`, and run it once. Then run `pnpm test:rls`. The test creates two disposable users in the project and deletes them.

## Spaces and invitations migration

After the diary migration, run `supabase/migrations/20261129020000_spaces_and_invitations.sql` once in the SQL Editor, then `pnpm test:rls`.

## Authentication for the hackathon (Supabase Free plan)

Email and password only. No custom SMTP and no custom email templates.

According to Supabase documentation (checked 2026-11-29), the built-in email service delivers **only to members of the project's team**, at about 2 messages per hour. It cannot send confirmation or reset emails to ordinary users.

### Development and demo only

1. Supabase > Authentication > Sign In / Providers > Email: turn **Confirm email** off.
2. In `.env.local`: `ALLOW_UNCONFIRMED_SIGNUPS=true`.

Both are needed. With Confirm email off and no flag, the app refuses sign-up. The register page states that addresses are not verified.

**This is not a security control on its own:** anyone with the publishable key can call Supabase directly, so the dashboard setting is what really decides. Anyone can register any address while it is off.

Consequences: no proof of email ownership, and no password reset (a forgotten password needs help from the project owner in the dashboard).

### Before a real production launch

Configure custom SMTP, turn Confirm email **on**, leave `ALLOW_UNCONFIRMED_SIGNUPS` false, then set the redirect URLs and test delivery. The app already handles `/auth/confirm` and `/auth/callback`. Set `NEXT_PUBLIC_PASSWORD_RESET_ENABLED=true` only after reset has been tested end to end.

Suggested template links for that stage:

- Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/account/update-password`

## Google sign-in (deferred)

Hidden until `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`. When credentials exist: create a Web application OAuth client; origin `http://localhost:3000`; redirect URI copied from Supabase's Google provider page; enter the client ID and secret in Supabase; allow `/auth/callback`.

## Google Cloud (Git Bash)

```bash
GC="$(cygpath -u "$LOCALAPPDATA")/Google/Cloud SDK/google-cloud-sdk/bin/gcloud"
"$GC" auth login
"$GC" config set project dearly-516209
"$GC" auth application-default login
"$GC" services list --enabled
```

Do not enable paid services before billing and event credits are confirmed.

## Local tools

Node 24.13.0 or later and npm 11.8 or later are needed for ADK (installed: 24.22.3, 11.19.1). pnpm 11.5.0 is installed.
