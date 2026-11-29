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
| 9 | 2026-11-29 | **Approved by product owner (non-negotiable):** sharing creates a fully independent copy. No sync, no cascade between versions, no relationship granting access to the original, explicit confirmation, nothing private copied automatically. Confirms decision 6 and replaces its link column with a private provenance record without a foreign key | Live link or synchronised entry | Privacy; each version has its own permissions and lifecycle. Implement in the shared diary phase |
| 10 | 2026-11-29 | **Approved:** on account deletion the user chooses to delete shared contributions or retain them without identifying account information; private data is always deleted; secure audited workflow | Always delete; always retain | User control, without destroying others' shared history. Details in DELETION_AND_LETTERS.md |
| 11 | 2026-11-29 | **Approved:** former members may delete their own contributions through a narrow server operation, with no restored access | No deletion after leaving; temporary re-entry | Keeps control of own content without exposing the space |
| 12 | 2026-11-29 | **Approved:** sending a letter creates an independent recipient copy, including attachments, after confirmation | Recipient reads the sender's record | Same privacy principle as decision 9; replaces the earlier letter design |
| 13 | 2026-11-29 | **Approved:** A removed contribution leaves "This contribution was removed"; others' comments stay; content never exposed | Delete the whole thread | Product owner decision |
| 14 | 2026-11-29 | **Approved:** No ownership transfer without consent: nominate, else invite, else close with member export | Automatic transfer to longest-standing member (rejected) | Product owner decision |
| 15 | 2026-11-29 | **Approved:** Understanding Cards deleted with the account | Retain anonymously | Product owner decision |
| 16 | 2026-11-29 | **Approved:** Sender's deletion removes their original; the recipient copy is kept (in both choices) | Delete copies when sender chooses deletion | Product owner decision |
| 17 | 2026-11-29 | **Approved:** Removed members may delete their own contributions without regaining access | Only voluntary leavers | Product owner decision |
| 18 | 2026-11-29 | **Approved:** Sent letters cannot be edited or recalled; recipient keeps the copy | Recall window | Product owner decision |
| 19 | 2026-11-29 | **Approved:** Initially letters only to people sharing at least one space | Any registered user | Product owner decision |
| 20 | 2026-11-29 | **Approved:** hackathon sign-in is Supabase email and password; Confirm email off for development and demo only; reset and Google deferred; no custom SMTP or templates | Custom SMTP now | Supabase Free plan email delivers only to team members |
| 21 | 2026-11-29 | **Approved:** autopush with 3-minute quiet period, checks for code, none for documentation, no history rewriting; must be tested and separately approved before starting. Replaces the watcher-off part of decision 2 once started | Controlled commits only | Owner wants regular GitHub activity |
| 22 | 2026-11-29 | Owner asked for basic colours and to run autopush. Interim design: cream, plum and rose with serif headings | Wait for owner designs | Owner can replace the tokens in globals.css |
| 23 | 2026-11-29 | **Owner clarification:** Dearly is a memory platform whose core includes a live two-page shared book; adds video, multiple spaces and evidence-based recall. Technical design (Yjs over private Supabase Realtime, one author per page) is proposed, not yet approved | Shared post list | The earlier design missed the product |
