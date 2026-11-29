# Project audit and revised architecture

2026-11-29. **Updated after decision 27.** The spaces migration was then revised in the repository ([MIGRATION_REVIEW.md](MIGRATION_REVIEW.md)); it is not applied. Per-requirement detail: [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md).

## 1. Basis and honest limits

- The inventory has the **original 267 requirements**, wording unchanged, plus **26 approved additions: 293**. It includes process, documentation and testing items, not only product features, and includes later additions.
- The original specification is now in [MASTER_SPEC.md](../MASTER_SPEC.md), verbatim. Every section has requirement IDs (2.2 within PRC-02; section 21, definition of done, is a standing rule, not an ID). **A sentence-by-sentence check has not been done.** Requirement descriptions remain summaries.
- Checks run for this audit: type check passed; 51 unit and local-database tests passed. Live tests were not rerun, because they write to the project. Last results today: permissions 13/13, app flows 10/10.

## 2. What actually works

| Area | State |
|---|---|
| Register, sign in, sign out, protected pages, profiles | **Works, tested on the real project** |
| Private diary: create, view, edit, delete, date, mood, tags | **Works, tested on the real project** |
| Usernames, spaces, invitations, removal | Code written; tested only on a local database; **migration not applied** |
| Redesigned sign-in, home, diary, People | Built; home and diary checked on desktop and phone |
| Open book | Mock-up and design only |
| Memory, both companions, any AI | **Nothing built.** Only two model test calls have been made |
| Photos, video, voice, reminders, dates, letters, cards, rituals, notifications, account deletion | Not built |
| Deployment | Not deployed |

| Status | Count |
|---|---|
| Implemented and verified | 15 |
| Implemented, unverified | 18 |
| In progress | 34 |
| Planned immediately | 154 |
| Planned later | 68 |
| Blocked | 4 |
| Missing from the roadmap | 0 |

## 3. Architecture map

```
 My Diary        Our Diary         People and Spaces      Account
 (private)       (open book)       (usernames, invites)   (auth, deletion)
     \                |                    |                  /
      ------------ Next.js server: identity and validation ---
                              |
        Supabase: Auth, PostgreSQL + RLS, Storage, Realtime, pgvector
                              |
          access decided here, before anything reaches a model
              /                                   \
   Personal AI agent                       Shared Memory agent
   (one user's data)                       (one space, history rules)
              \___________ Gemini on Vertex AI __________/
```

| Agent or system | Handles |
|---|---|
| **Personal agent** | Personal memory and sources, diary help, tag suggestions, letters, reminders, dates and events, voice, companion look and personality, history, rediscovery |
| **Shared Memory agent** | Shared memory and media search, shared dates, milestones and events, shared reminders, help with shared writing, Understanding Card summaries, rediscovery |
| **Not an agent** (ordinary code) | Sign-in, permissions, invitations, saving, live sync, scheduling, deletion, sending letters, consent |

The two agents may share one service and one model. They differ by **which data their tools can reach**, which the server fixes from the signed-in user and the screen. The model never chooses scope.

**Understanding Cards** are their own experience; the shared agent only summarises cards explicitly shared with the reader.

**Memory design:** records stay in their own tables; `memories`, `memory_sources` and `memory_embeddings` index only what has consent; chat history is stored separately and is not the memory.

**Open book:** Yjs (a conflict-safe format) per page, each change saved to the database before delivery. Yjs and Realtime are researched but **not tried**.

## 4. Decisions and remaining conflicts (updated after decision 27)

| Topic | Outcome |
|---|---|
| Export | Later; not built now |
| Agents | Two; mapping in [AGENT_ARCHITECTURE.md](../AGENT_ARCHITECTURE.md) |
| Date discovery | Automatic suggestions and manual action, with approval |
| Public demo | Sign-up closed if deletion is unfinished |
| Page editing | Own page only |
| New requirements | 7 added; inventory is now 293 |

**Resolved by decision 28:** (A) the personal companion uses the owner's diary without "Add to memories"; (B) both kinds of Understanding Cards; (C) no automatic deletion while export is unavailable.

## 5. Missing functionality

**Not built:** everything in the table above marked so.

**Built but untested:** the spaces and invitation migration on the project; invitation screens end to end; simultaneous requests; phone layout of People and space pages.

**Left out of the earlier MVP build order** (now placed in the roadmap): reminders and dates; voice; letters; Understanding Cards; rituals; notifications; timeline, calendar, search, pinning, rich text and autosave; sharing private copies; profile editing and preferences; onboarding; editing extracted memories; the shared agent as its own step.

**Backend without UI, or UI without backend:** owners cannot rename or delete a space (no function or screen); companion and Our Diary appear in navigation as "soon" only.

**Security and privacy gaps**

The two migration gaps and related issues are fixed in the repository and tested locally; see [MIGRATION_REVIEW.md](MIGRATION_REVIEW.md). Still open:

| Gap | Fix |
|---|---|
| Anyone can register any email while confirmation is off | Close sign-up on the public demo |
| No security headers; no app-level limit on sign-in or other forms | Before deployment |
| Password change does not ask for the current password | Require it |
| Ownerless spaces have no recovery path | Ownership workflow |
| README describes features that do not exist | Before submission |

**Requirement IDs:** the previously unlisted details now have IDs (18 added, decision 28). Inventory: 267 original + 7 + 18 = **292**, plus SEC-16: **293**.

## 6. Revised roadmap

| Step | Work | Needs first | Test before moving on |
|---|---|---|---|
| 0 | Foundation | | Done |
| 1 | Apply the revised spaces migration; verify; deploy a skeleton early | Your approval and apply | Two accounts plus outsider; removal |
| 2 | Live delivery trial | Step 1 | Removed member receives nothing |
| 3 | Open book | Step 2 | Both write; disconnect and reload lose nothing |
| 4 | Gemini test call; consent; memory indexing and retrieval | Billing; Google login | Isolation, revocation, no invented answer |
| 5 | Personal agent and companion | Step 4 | Uses only authorised data |
| 6 | Shared Memory agent | Steps 3, 4 | History rules apply to answers |
| 7 | Dates and reminders | Step 4; a scheduler | Unconfirmed dates never remind |
| 8 | Voice | Storage, step 4 | No recording without action |
| 9 | Photo and video attachments | Storage | Files private |
| 10 | Account deletion, ownership, former members | Content exists | Deletion test set |
| 11 | Deploy, rehearse, submit | | Live demo |
| 12 | After the buildathon: letters, Understanding Cards, sharing copies, rituals, notifications, timeline and calendar, diary refinements, verification email and Google sign-in | | |

**Can run in parallel:** your billing and credit check; Google login; designs for cards and letters; companion appearance; demo script; submission text. Code steps 1 to 4 are sequential.

**Realistic by 4 December:** steps 1 to 4, a simple form of 5 and 6, deployment. Steps 7 and 8 are doubtful. Steps 9 and 10 are unlikely. "Immediate" states priority, not a promise: 154 items cannot all be built and tested in about five days. Anything unfinished will be reported by ID.

**Testing at every step:** type check, lint, unit tests, local database tests, live tests with separate accounts, and a browser check on desktop and phone.

## 7. Risks

| Risk | Detail | Mitigation |
|---|---|---|
| Live collaboration | No ordering guarantee; no official Yjs connector for Supabase | Trial first; idempotent merging; save before delivery; disconnect tests |
| Removal from live feed | Supabase does not promise immediate cut-off | Gate test; fall back to server fetching about once a second |
| Database permissions | A wrong policy exposes private writing | Local tests, then live tests per table; no direct writes to sensitive tables |
| AI retrieval | Invented or mis-scoped answers | Search as the user; verify cited sources; "nothing found" |
| Consent revocation | Leftover embeddings or cached answers | Delete in one transaction; tests; disclose that data already processed cannot be recalled |
| Cross-user leakage | Logs, history, metadata, invitation lists | No content in logs; history under the same access rule; fix the gap above |
| Reminder scheduling | No scheduler chosen; time zones | Verify a Supabase or Cloud scheduler; store time zone; unique key against duplicates |
| Voice | Browser formats differ, especially iPhone | Detect supported format; test on a real phone; typed fallback |
| Account deletion | Partial deletion; ownership; shared content | Resumable steps, test accounts only, no public launch until done |
| Deployment and billing | Billing and credits unverified; Vercel needs Cloud Run for Google access; free projects pause after a week idle | Verify now; deploy early; set a budget alert; keep the project active |
| Time and machine | Five days; 3.9 GB memory | Fixed order; report slips immediately |

## 8. Buildathon plan

| Date | Target | Demo steps covered |
|---|---|---|
| 29-30 Nov | Step 1; billing check; Gemini test call | Sign in, username, space, invite, accept |
| 30 Nov-1 Dec | Steps 2 and 3 | Open book, simultaneous writing, saving |
| 2 Dec | Step 4 | Add to memories, question, source-backed answer, revocation |
| 3 Dec | Simple personal agent and shared agent; basic date finding if time; deploy | Companions |
| 4 Dec | Close sign-up, prepared accounts, rehearse, submit | Whole flow |

**Blockers:** spaces migration fixed and awaiting approval; credits unverified; ADK not tried; no Vercel or Cloud Run deployment access set up; no data backup. Cleared: Gemini and embedding test calls succeed.

## Note: diary entry count (2026-11-29)

A read-only check saw one diary entry and a later one saw none. The owner confirmed deleting it intentionally. No data loss.
