# AI providers

Checked on 2026-11-30 against Google's pages. Prices, limits and terms change; check again before relying on them.

## Choosing

| `AI_PROVIDER` | Service | Used for |
|---|---|---|
| empty or `vertex` (default) | Vertex AI | Real data. Needs Google Cloud billing |
| `developer` | Gemini Developer API, free tier | Invented test data only |

Any other value stops AI. Nothing switches by itself, and staging is on `vertex`. The agents, tools and permissions are the same for both; only the client differs (`src/features/companion/core/provider.ts`).

## Privacy of the free tier

Google's [API terms](https://aistudio.google.com/docs/terms) (effective 2026-03-23), for unpaid use: "Do not submit sensitive, confidential, or personal information to the Unpaid Services."

- Google may use what is sent, and the replies, to improve its products. People may read and annotate it.
- Users must be 18 or over; no apps likely to be used by minors.
- Apps offered in the EEA, Switzerland or the UK must use the paid service.

So with `developer`, the server refuses unless the asker, and for a shared space every member and every author of a shared page, is listed in `AI_SYNTHETIC_USERNAMES`. Shared reminder text is not sent in this mode. The privacy notice says it is test mode.

The guard checks accounts, not words. Whoever uses a listed account must type only invented content.

## Limits and model

- `gemini-3.8-flash`: stable; function calling, structured output and low thinking supported; free for input and output.
- Free quota: Google's page does not state it. Third-party reports say 5 requests a minute and 20 a day per project (unverified; see AI Studio's rate-limit page). One question takes 1 to 5 calls.
- Paid price: $0.75 input and $3.75 output per million tokens through 2026, doubling on 2027-01-01.
- The Buildathon requires Google Cloud credits to be used (MASTER_SPEC section 17); free-tier calls use none.

## Turning on test mode (owner)

1. Create a key in AI Studio on a project without billing. Never paste it into chat.
2. Locally, add `AI_PROVIDER=developer`, `GEMINI_API_KEY`, `AI_SYNTHETIC_USERNAMES` to `.env.local`.
3. On Vercel only if wanted: add the same, with the key marked Sensitive. This changes staging's AI for listed accounts, and makes it refuse everyone else.

Do not set `GOOGLE_API_KEY` (it would take precedence) or any `NEXT_PUBLIC_` form.

## Status (2026-12-02)

Working. A key was added locally and real calls were made on **invented data only**.

| Check | Result |
|---|---|
| Personal Agent, real model (`supabase/ai/personal-agent`) | 4 of 4 passed |
| Shared Agent, real model, direct tests (`supabase/ai/shared-agent`) | 4 of 4 passed; the 2 app-based tests are skipped in this mode by design |
| Event and reminder tools, real model (`supabase/ai/planner`) | 5 of 5 passed |
| Non-test account in the running app | Refused with "Nothing was sent"; no diary text shown |

**Model.** Free-tier default is `gemini-3.5-flash-lite` (function calling, structured output and the tool loop all worked). On 2026-12-02 `gemini-3.8-flash` and `gemini-3.7-flash` both returned 503 "high demand" on this key, and `gemini-2.5-flash` returned "no longer available to new users". Set `GEMINI_MODEL` to try another. Vertex AI keeps `gemini-3.8-flash`.

**Quota, from Google's own error:** 15 requests a minute per model on the free tier. Running suites back to back exceeds it (429); the planner tests pause between tests. The daily limit was not reached.

**Limits of this evidence.** Free-tier output, invented data, a lite model. It shows the code and tools work with a real model. It does not show how `gemini-3.8-flash` on Vertex AI behaves, and staging still uses Vertex AI with billing off.
