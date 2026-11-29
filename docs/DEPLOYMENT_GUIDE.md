# Deployment guide

**State: nothing is deployed. Steps are an outline to be verified when performed.**

1. Apply migrations to the Supabase project and run permission tests.
2. Confirm billing and event credits before enabling Google services.
3. Deploy the agent service to Cloud Run with a least-privilege service account (if decision 8 holds).
4. Import the repository into Vercel; set environment variables there. The secret key is server only.
5. Update Supabase Site URL and redirect URLs, and Google OAuth origins.
6. Configure custom SMTP.
7. Verify on the live address: sign-up, email, login, reset, diary, sharing, AI journeys, isolation between two accounts.

Note: pushes to `main` may deploy automatically once Vercel is connected, so only verified work is pushed.
