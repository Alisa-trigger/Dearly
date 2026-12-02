# Deployment status

Longer guide: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). Last updated 2026-11-30.

- Staging: https://dearly-staging-murex.vercel.app (Vercel Hobby, project `dearly-staging`, functions in Singapore). Deployed from the developer machine with the Vercel CLI, not automatically from GitHub.
- Backend: one Supabase project, shared with local development. Registration closed.
- AI: Vertex AI, `gemini-3.8-flash`, location `us`. Service account `dearly-staging-ai` (Vertex AI user only), pool `vercel-staging`. **Billing off, so every AI call is refused.**

Variables on Vercel (production), names only: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`, `NEXT_PUBLIC_PASSWORD_RESET_ENABLED`, `ALLOW_UNCONFIRMED_SIGNUPS`, `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION`, `GCP_PROJECT_NUMBER`, `GCP_SERVICE_ACCOUNT_EMAIL`, `GCP_WORKLOAD_IDENTITY_POOL_ID`, `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID`.

Migrations pending the owner (apply in this order, then deploy): `20261202000000_reminder_source_links.sql`, `20261202010000_events_and_sources.sql`. The deployed staging app is older than these and must not be redeployed before both are applied.

Database migrations applied: [`supabase/applied-migrations.json`](../supabase/applied-migrations.json).
