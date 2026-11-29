# Environment setup

**State: Supabase and Google Cloud are not yet configured. Never paste secrets into chat or commit them.**

## Variables (`.env.local`, copied from `.env.example`)

| Variable | Why | Where to get it | Needed |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project address | Supabase > Project Settings | Before integration testing |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and user requests | Project Settings > API Keys | Before integration testing |
| `SUPABASE_SECRET_KEY` | Narrow server jobs | Same page | Before integration testing |
| `NEXT_PUBLIC_SITE_URL` | Auth redirect links | `http://localhost:3000`, later the Vercel address | Now has a default |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Shows the Google button | `true` after Google setup | Optional |
| `GOOGLE_CLOUD_PROJECT` | Project ID | `dearly-516209` | Before AI testing |
| `GOOGLE_CLOUD_LOCATION` | Model region | Chosen after verification | Before AI testing |
| `GOOGLE_GENAI_USE_ENTERPRISE` | Use Vertex AI, per ADK docs | `true` | Before AI testing |

The database password is typed into the terminal when applying migrations and is not stored here.

## Apply the database migration

In Supabase, open SQL Editor, paste the whole of `supabase/migrations/20261129000000_profiles.sql`, and run it once. Then run `pnpm test:rls`. The test creates two disposable users in the project and deletes them.

## Supabase dashboard

1. Create a development project.
2. Authentication: keep email confirmation on.
3. URL configuration: Site URL `http://localhost:3000`; allow `http://localhost:3000/**`.
4. Email templates:
   - Confirm signup link: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
   - Reset password link: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/account/update-password`
5. Verify: register a test user and receive the email.

## Google sign-in (optional until credentials exist)

1. Google Cloud console: create a Web application OAuth client.
2. Authorised origin `http://localhost:3000`.
3. Authorised redirect URI: copy the callback URL shown on Supabase's Google provider page.
4. Enter the client ID and secret in that Supabase page, not in this repository.
5. Allow `/auth/callback` in Supabase redirect URLs.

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

Node 24.13.0 or later and npm 11.8 or later are needed for ADK (installed: 24.3.0, 11.4.2). pnpm 11.5.0 is installed.
