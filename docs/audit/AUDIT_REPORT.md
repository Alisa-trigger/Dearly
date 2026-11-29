# Project audit and revised architecture

2026-11-29. **For review. No code, database or infrastructure changes were made.** Per-requirement detail: [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md).

## 1. Basis and honest limits

- The inventory has **267 requirements**, all preserved. It includes process, documentation and testing items, not only product features, and includes later additions.
- **No original PRD file is in the repository.** Descriptions are summaries written from the owner's chat messages. Please save the original as `docs/MASTER_SPEC.md` so it can be checked line by line.
- Checks run for this audit: type check passed; 51 unit and local-database tests passed. Live tests were not rerun, because they write to the project. Last results today: permissions 13/13, app flows 10/10.

## 2. What actually works

| Area | State |
|---|---|
| Register, sign in, sign out, protected pages, profiles | **Works, tested on the real project** |
| Private diary: create, view, edit, delete, date, mood, tags | **Works, tested on the real project** |
| Usernames, spaces, invitations, removal | Code written; tested only on a local database; **migration not applied** |
| Redesigned sign-in, home, diary, People | Built; home and diary checked on desktop and phone |
| Open book | Mock-up and design only |
| Memory, both companions, any AI | **Nothing built. No Gemini call has ever been made** |
| Photos, video, voice, reminders, dates, letters, cards, rituals, notifications, account deletion | Not built |
| Deployment | Not deployed |

| Status | Count |
|---|---|
| Implemented and verified | 15 |
| Implemented, unverified | 18 |
| In progress | 31 |
| Planned immediately | 134 |
| Planned later | 63 |
| Blocked | 6 |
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

## 4. Conflicts that need your decision

| # | Conflict | Recommendation |
|---|---|---|
| 1 | You say export is not in scope, but requirement SEC-09 (from your first specification) and your approved space-closure rule (OWN-03: members can export) require it | Keep both listed as later. Decide what closing a space offers members meanwhile |
| 2 | AGT-02 requires four distinct agents; you now describe two | Adopt two. Keep AGT-01 to AGT-06 as separate duties inside them, and reword AGT-02 with your approval |
| 3 | Diary text should reveal dates and reminders, but AI may read an entry only after "Add to memories" | Detect dates only in added entries, or when you press "Find dates" on an entry |
| 4 | A public demo link is a public launch, and account deletion will probably be unfinished | Close public sign-up on the demo and use prepared accounts |
| 5 | "Live collaborative editing" could mean co-editing one page | Unchanged: each person edits only their own page |
| 6 | Voice was moved to later earlier today; this direction makes it immediate | Follow the newer direction, at step 8 |

## 5. Missing functionality

**Not built:** everything in the table above marked so.

**Built but untested:** the spaces and invitation migration on the project; invitation screens end to end; simultaneous requests; phone layout of People and space pages.

**Left out of the earlier MVP build order** (now placed in the roadmap): reminders and dates; voice; letters; Understanding Cards; rituals; notifications; timeline, calendar, search, pinning, rich text and autosave; sharing private copies; profile editing and preferences; onboarding; editing extracted memories; the shared agent as its own step.

**Backend without UI, or UI without backend:** owners cannot rename or delete a space (no function or screen); companion and Our Diary appear in navigation as "soon" only.

**Security and privacy gaps found in the code**

| Gap | Severity | Fix |
|---|---|---|
| `set_username` has no rate limit, so a new account can test unlimited names to learn which exist | Medium | Rate limit it **before the migration is applied** |
| `list_my_invitations` still shows a space's current name to someone declined or removed | Medium | Return the name only while pending or while a member |
| A rate-limited search says "No one has that username" | Low | Return a clear "try again later" |
| Anyone can register any email while confirmation is off | Accepted for demo | Close sign-up on the public demo |
| No security headers; no app-level limit on sign-in or other forms | Medium | Add before deployment |
| A signed-in session can change the password without re-entering it | Low | Require the current password |
| Deleting a user outside the app leaves a space with no owner | Low | Covered by the ownership workflow |
| README describes features that do not exist | Low | Correct before submission |

**Details in your new direction without their own requirement ID.** They are *candidates, not part of the 267*; approve before I add them: link entries to people and places; categories separate from tags; suggested tags; complete, edit and delete reminders; reminder recurrence and no duplicates; reminders requested in conversation; shared reminders; spoken conversation with the companion; shared writing help; shared rediscovery; a privacy settings screen.

## 6. Revised roadmap

| Step | Work | Needs first | Test before moving on |
|---|---|---|---|
| 0 | Foundation | | Done |
| 1 | Fix the two gaps; apply spaces migration; verify; deploy a skeleton early | Your approval and apply | Two accounts plus outsider; removal |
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

**Realistic by 4 December:** steps 1 to 4, a simple form of 5 and 6, deployment. Steps 7 and 8 are doubtful. Steps 9 and 10 are unlikely. "Immediate" states priority, not a promise: 134 items cannot all be built and tested in about five days. Anything unfinished will be reported by ID.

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

## 8. What to review

1. The architecture in section 3.
2. The six decisions in section 4.
3. Whether to add the candidate requirements.
4. The roadmap order, then approval to start step 1 with the two fixes.
