# Google Cloud verification checklist

Project `dearly-516209`. Last updated 2026-11-29. **Never share keys, tokens or payment details in chat or commit them.**

## Verified by test

| Check | Result |
|---|---|
| Vertex AI API | Enabled |
| Cloud Run API | Enabled (nothing deployed) |
| `gemini-3.8-flash`, location `us` | HTTP 200, replied; on-demand traffic |
| `gemini-embedding-001`, `us-central1`, 768 dimensions | HTTP 200, vector of 768 |
| Credentials used | This computer's Application Default Credentials |

On-demand use is billable. The test was a few dozen tokens.

## Not verified

| Check | Why | Where to look |
|---|---|---|
| Billing enabled and which account | Reported connected by the owner. The Cloud Billing API is disabled, so it could not be read | [Linked billing account](https://console.cloud.google.com/billing/linkedaccount?project=dearly-516209); [all projects](https://console.cloud.google.com/billing/projects) |
| Account open | Same | [Account management](https://console.cloud.google.com/billing/manage) |
| DevFest credits redeemed | No command shows this | [Billing](https://console.cloud.google.com/billing), choose the account, then **Credits** |
| Active, remaining balance, expiry | Same | Same page: status, remaining value, end date |
| Covers Vertex AI / Gemini | Depends on the credit's terms | The credit's scope or terms on that page; later, **Reports** filtered by service, with credits shown |
| Covers Cloud Run | Same | Same |

The exact Console location of Credits could not be confirmed from documentation (that page returned "not found").

## Commands (optional, Git Bash)

```bash
GC="$(cygpath -u "$LOCALAPPDATA")/Google/Cloud SDK/google-cloud-sdk/bin/gcloud"
"$GC" auth login                      # your own browser sign-in
"$GC" beta billing projects describe dearly-516209   # billingEnabled and billingAccountName
"$GC" services list --enabled --project dearly-516209
```

The billing command may ask to install a component or enable the Cloud Billing API; both are free. There is no command for credit balance.

## Recommended

Create a budget with email alerts: [Budgets and alerts](https://console.cloud.google.com/billing/budgets). A budget warns; it does not stop spending.

## Evidence to keep for the hackathon

Screenshots of the linked account, the credit with balance and expiry, and a Reports view showing Vertex AI usage with the credit applied (usage can take a day to appear).
