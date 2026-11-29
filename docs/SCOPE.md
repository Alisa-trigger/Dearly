# Essential and later requirements

Generated 2026-11-29 from [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md), which holds acceptance criteria and evidence. **267 requirements: 160 essential, 107 later. None removed.** Later means after the hackathon demo, not dropped.

Notes: ACD-08 (Understanding Cards deleted with the account) is later only because cards are not built; it applies from the day they are. ACD-07 and the other deletion rules bind the database design now.

## Essential for the hackathon (160)

| ID | Requirement | Status |
|---|---|---|
| PRC-01 | Read-only inspection before changes; preserve existing work | TESTED |
| PRC-02 | Report before and after each meaningful operation; show failures | IN PROGRESS |
| PRC-03 | Small verifiable stages; approval before destructive, paid or irreversible actions | IN PROGRESS |
| PRC-04 | Live progress log and decision log with status summary | IN PROGRESS |
| PRC-05 | Phase and session summaries with exact next steps | IN PROGRESS |
| PRC-06 | Meaningful commits after verified operations; regular pushes to main; report hash, files, checks, result | IN PROGRESS |
| PRC-07 | No secrets, env files or sensitive data committed; .gitignore correct | IN PROGRESS |
| PRC-08 | Run type check, lint, tests before commit; no broken or unverified milestones; no force push | IN PROGRESS |
| PRC-09 | Safe autopush (decision 21); not started without approval of the tested version | TESTED |
| PRC-10 | Traceability maintained; final full audit | IN PROGRESS |
| PRD-01 | AI is a bridge to human relationships; no dependency, manipulation or guilt | NOT STARTED |
| PRD-02 | Not a generic chatbot or notes app, surveillance or monitoring tool; every feature serves journaling, memory, expression or connection | NOT STARTED |
| AUTH-01 | Supabase Auth only, with the official Next.js App Router SSR integration | TESTED |
| AUTH-02 | Email and password registration and login | TESTED |
| AUTH-05 | Logout and secure session management; expired sessions handled | TESTED |
| AUTH-07 | Protected routes and authenticated server operations; client checks never the only layer | TESTED |
| AUTH-08 | Profile created automatically, linked to auth user ID | TESTED |
| AUTH-09 | Correct sessions across server and client components | TESTED |
| AUTH-10 | Authentication and authorisation tested before diary and agent features | TESTED |
| DRY-01 | Create, edit, delete private entries | TESTED |
| DRY-04 | Titles, dates, timestamps | TESTED |
| DRY-07 | Image attachments | NOT STARTED |
| DRY-13 | Private and explicitly shared states, clear before saving or sharing | IN PROGRESS |
| SPC-01 | Create shared space | IMPLEMENTED |
| SPC-02 | Invite, accept, decline | IMPLEMENTED |
| SPC-03 | Remove members and manage membership | IMPLEMENTED |
| SPC-04 | Shared timeline and entries | NOT STARTED |
| SPC-05 | Shared images and attachments | NOT STARTED |
| SPC-10 | Membership permissions; membership never exposes a private diary | IN PROGRESS |
| BTW-01 | Collaborative journaling with individual contributions | NOT STARTED |
| FND-01 | Natural-language questions over authorised scope | NOT STARTED |
| FND-02 | Semantic search with metadata filtering | NOT STARTED |
| FND-03 | Grounded answer with source entry, date, excerpt, people, relevance and link | NOT STARTED |
| FND-04 | Never invent; say when nothing matches | NOT STARTED |
| CMP-01 | Per-user animated companion, not a generic chat window | NOT STARTED |
| CMP-03 | Customise name, personality, communication style, interaction preferences | NOT STARTED |
| CMP-05 | Writing help, organising, reflection, prompts | NOT STARTED |
| CMP-07 | Never claims to be human, fosters dependency, guilts, fakes knowledge or leaks others' data | NOT STARTED |
| LIV-02 | Writing indicator in shared spaces only; never private typing | NOT STARTED |
| LIV-03 | Realtime shared updates and new-entry notice; handles disconnect | NOT STARTED |
| LIV-04 | No emotion inference or engagement pressure | NOT STARTED |
| STK-01 | Next.js App Router, TypeScript, React, Tailwind, modular components | IN PROGRESS |
| STK-02 | Supabase PostgreSQL, Auth, Storage, Realtime, RLS, pgvector; no Firebase | NOT STARTED |
| STK-03 | Gemini primary; ADK TypeScript preferred; verify packages and models | IN PROGRESS |
| STK-04 | Cloud Run for agent backend if compatible; Vercel for frontend | NOT STARTED |
| STK-05 | Modular monolith with separated layers | NOT STARTED |
| STK-06 | No unnecessary dependencies or silent stack changes | IN PROGRESS |
| GCP-01 | Use project dearly-516209 consistently | BLOCKED |
| GCP-02 | Check auth, enabled APIs, Vertex AI API; enable only after billing confirmed | BLOCKED |
| GCP-03 | Redeem credits; verify billing account, linkage, billing path and attribution; keep evidence | BLOCKED |
| GCP-04 | No unexpected paid services or cost; never assume credits | IN PROGRESS |
| AGT-01 | Orchestrator: routing, authorised context, output validation, failures, coherent response, tracking | NOT STARTED |
| AGT-03 | Companion Agent | NOT STARTED |
| AGT-04 | Memory Agent: extract people, places, topics, events, dates; summarise; embed; retrieve; verify; keep source and scope | NOT STARTED |
| AGT-07 | Each run: task id, input validation, context, tools, structured output, errors, status, logging, tests | NOT STARTED |
| AGT-08 | Permissions and persistence are deterministic code; model never decides access | NOT STARTED |
| WFL-01 | Voice or text to approved entry, extraction, embeddings, storage with source and permissions, then grounded recall | NOT STARTED |
| MEM-01 | Extract structured information from approved entries only | NOT STARTED |
| MEM-03 | Delete derived memories, embeddings and caches | NOT STARTED |
| MEM-04 | Create and store embeddings | NOT STARTED |
| DB-01 | All listed tables or a justified alternative | IN PROGRESS |
| DB-02 | Per table: keys, fields, types, constraints, indexes, ownership, visibility, timestamps, deletion; documented before implementation | IN PROGRESS |
| DB-03 | UUIDs, created_at and updated_at, migrations in Git, no needless redundancy | NOT STARTED |
| DB-04 | Data boundaries: explicit owners and spaces; derived data and media inherit source access; candidates separate from confirmed; letter states; no secret leakage in logs | NOT STARTED |
| SEC-01 | Private diary readable only by owner and owner's processing | IN PROGRESS |
| SEC-02 | Shared data only to authorised members | NOT STARTED |
| SEC-03 | RLS on every sensitive table, tested with different users | IN PROGRESS |
| SEC-04 | Permissions enforced server side before retrieval or model call; not frontend or prompts | NOT STARTED |
| SEC-05 | Secret key server only; independent identity and permission checks when used | NOT STARTED |
| SEC-06 | Private buckets; validate type, size, MIME, owner, scope; signed URLs | NOT STARTED |
| SEC-07 | Prompt-injection defence; entries are data | NOT STARTED |
| SEC-08 | AI cannot change permissions, expose secrets, read unauthorised data, run SQL, send, invent or diagnose | NOT STARTED |
| SEC-09 | Data export | NOT STARTED |
| SEC-10 | Data and account deletion | NOT STARTED |
| SEC-11 | Revoke shared access | NOT STARTED |
| SEC-12 | Input validation and rate limiting | NOT STARTED |
| SEC-13 | Secure sessions, env protection, safe errors, least privilege, CORS, common web vulnerabilities | NOT STARTED |
| SEC-14 | Audit logging | NOT STARTED |
| API-02 | Server-side privileged operations; validated schemas; consistent errors and status codes; documented contracts | IN PROGRESS |
| UX-01 | Implement owner's designs faithfully; no independent redesign or new identity | IN PROGRESS |
| UX-02 | Responsive and mobile layouts | IN PROGRESS |
| UX-03 | Reusable components, design tokens, clear navigation | IN PROGRESS |
| UX-04 | Loading, empty, error, success states and form validation | IN PROGRESS |
| UX-06 | No dead buttons or mock data posing as real; label incomplete features | NOT STARTED |
| ENV-01 | .env.example with only needed variables and current names | IN PROGRESS |
| ENV-02 | Explain each credential: why, where from, where to enter, how to verify, when needed; never ask in chat or invent | IN PROGRESS |
| TST-01 | User A cannot read B's private diary | TESTED |
| TST-03 | Members read authorised shared entries | NOT STARTED |
| TST-04 | Non-members cannot access a space | NOT STARTED |
| TST-05 | Revoked members lose access | NOT STARTED |
| TST-07 | Private content never reaches another user's agent | NOT STARTED |
| TST-08 | Retrieval cannot cross permissions | NOT STARTED |
| TST-09 | Deleting a source removes derived embeddings and caches | NOT STARTED |
| TST-12 | Uploads cannot bypass access control | NOT STARTED |
| TST-15 | Type check, lint, unit, integration, build, browser and permission checks per phase; never report unrun tests | NOT STARTED |
| DOC-01 | PRODUCT_SPEC, SYSTEM_ARCHITECTURE, DATABASE_SCHEMA, AGENT_ARCHITECTURE, SECURITY_MODEL, API_CONTRACTS, TESTING_STRATEGY, IMPLEMENTATION_ROADMAP, DECISION_LOG, PROGRESS_LOG, ENVIRONMENT_SETUP, DEPLOYMENT_GUIDE, HACKATHON_SUBMISSION | IMPLEMENTED |
| DOC-02 | Documents describe actual implementation and are updated with changes | IN PROGRESS |
| PHS-00 | Phase 0 inspection | TESTED |
| PHS-01 | Phase 1 foundation | IN PROGRESS |
| PHS-02 | Phase 2 core application | NOT STARTED |
| PHS-03 | Phase 3 AI and memory | NOT STARTED |
| PHS-05 | Phase 5 integration and polish, permission-safe demo data | NOT STARTED |
| DEP-01 | Deploy frontend to Vercel and backend to Cloud Run if required | NOT STARTED |
| DEP-02 | Verify env vars, migrations, auth and AI workflows live | NOT STARTED |
| HAK-01 | README, demo video, submission details by 2026-12-04 23:59 PKT | NOT STARTED |
| HAK-02 | Primary demo: account, memory, companion help, approval, extraction, storage, embeddings, question, retrieval, source link | NOT STARTED |
| ACD-01 | Explicit choice to delete or anonymously retain shared contributions, both explained before confirmation | NOT STARTED |
| ACD-02 | Private diary, companion data and private media deleted | NOT STARTED |
| ACD-03 | Derived memories, embeddings, indexes and caches follow the choice and source permissions | NOT STARTED |
| ACD-04 | Retained contributions expose no private account information | NOT STARTED |
| ACD-05 | Secure, auditable, resumable deletion workflow | NOT STARTED |
| ACD-06 | Ownership, sole-member, placeholder, letter and card edge cases | NOT STARTED |
| LFT-01 | Former member may delete own contributions without regaining access | NOT STARTED |
| LFT-02 | Cannot edit or delete others' contributions; narrow server operation verifying authorship | NOT STARTED |
| LFT-03 | Attachments and derived records handled consistently | NOT STARTED |
| ACD-07 | Removed contributions show "This contribution was removed"; others' comments kept; deleted content never exposed | NOT STARTED |
| OWN-01 | Owner asked to nominate a successor before deletion; otherwise eligible members invited | NOT STARTED |
| OWN-02 | No ownership transfer without consent | NOT STARTED |
| OWN-03 | Safe closure when nobody accepts, preserving export of permitted data | NOT STARTED |
| LFT-04 | Removed members keep the narrow deletion right | NOT STARTED |
| AUTH-16 | Email confirmation off only for development and demo, explicitly; never silently in production | TESTED |
| AUTH-17 | Password reset not presented as functional until delivery is configured and tested | TESTED |
| BOOK-01 | Shared diary looks and behaves like an open book with two facing pages, not a chat or post list | NOT STARTED |
| BOOK-02 | Each person's typing appears live to the other, both at once | NOT STARTED |
| BOOK-03 | Separate authorship per page; only the author writes it | NOT STARTED |
| BOOK-04 | Presence and typing indicators only inside the open shared book; never private typing | NOT STARTED |
| BOOK-05 | Autosave and draft recovery | NOT STARTED |
| BOOK-06 | Simultaneous edits and network loss never overwrite or lose text | NOT STARTED |
| BOOK-07 | Saved book history that can be revisited | NOT STARTED |
| BOOK-09 | Optimised for two people; more participants possible later | NOT STARTED |
| BOOK-10 | Removed members stop receiving live writing | NOT STARTED |
| PPL-01 | Add or invite friends and family | IMPLEMENTED |
| PPL-02 | Several shared spaces and diaries, each with own members, content, memory index and permissions | IN PROGRESS |
| RET-01 | Distinguish personal memories, shared memories and explicit copies | NOT STARTED |
| RET-02 | Evidence from entries, book pages, photos and descriptions, dates, transcripts, people and places | NOT STARTED |
| RET-03 | Time and order questions: last year, first, last birthday, a given month | NOT STARTED |
| RET-04 | Answers include dates, excerpts and links to authorised originals; nothing invented | NOT STARTED |
| RET-05 | Never another person's private diary through a shared space | NOT STARTED |
| CMP-08 | Companion keeps conversation history; visual companion and backend agent are separate | NOT STARTED |
| BOOK-11 | Spreads created manually at any time; daily ones only suggested, never created empty | NOT STARTED |
| BOOK-12 | Past pages editable, with edited indicator and revision history | NOT STARTED |
| BOOK-13 | Pause live sharing; drafts safe; both see paused state | NOT STARTED |
| BOOK-14 | Live updates are durably saved; refresh or reconnect loses no saved writing | NOT STARTED |
| RET-06 | Add to memories is explicit and reversible; removal excludes content from retrieval | NOT STARTED |
| UX-07 | Keepsake design: ivory paper, muted plum, dusty rose, serif, texture, two-page layout | IN PROGRESS |
| PPL-03 | Every user has a unique, validated username | IMPLEMENTED |
| PPL-04 | Search by username shows only appropriate profile information; no private data | IMPLEMENTED |
| PPL-05 | Send a shared-space invitation; only authorised members | IMPLEMENTED |
| PPL-06 | Recipient sees pending invitations in Dearly and can accept or decline | IMPLEMENTED |
| PPL-07 | Membership only after server-validated acceptance; then book access by permission | IMPLEMENTED |
| PPL-08 | View pending, accepted and declined invitations | IMPLEMENTED |
| PPL-09 | No duplicate or self invitations | IMPLEMENTED |
| PPL-10 | Expired, revoked and accepted invitations handled; RLS and tests | IMPLEMENTED |
| UX-08 | Proper redesign across authentication, home, My Diary, Our Diary, People and companion, per UI_DIRECTION | IN PROGRESS |
| UX-09 | Avoid template dashboards, excess rounded cards, random gradients, needless decoration, inconsistency and dead buttons | NOT STARTED |
| PPL-11 | Only the space creator invites in the MVP | IMPLEMENTED |
| PPL-13 | Creator explicitly chooses history access before sending; default none; clearly stated | IMPLEMENTED |
| BOOK-15 | Participants see shared history with authorship and revision records, within their access | NOT STARTED |
| RET-07 | Retrieval honours history access | NOT STARTED |
| RET-08 | Editing a remembered page requires the author to update memory permission | NOT STARTED |

## Later roadmap (107)

| ID | Requirement | Status |
|---|---|---|
| PRD-03 | Serves couples, friends, siblings, parents and children, distant families, individuals | NOT STARTED |
| AUTH-03 | Email verification | DEFERRED |
| AUTH-04 | Password recovery and reset | DEFERRED |
| AUTH-06 | Google OAuth architecture and configuration | DEFERRED |
| AUTH-11 | User profiles and profile editing | NOT STARTED |
| AUTH-12 | User preferences | NOT STARTED |
| AUTH-13 | Onboarding, understandable without technical knowledge | NOT STARTED |
| AUTH-14 | Companion creation during onboarding | NOT STARTED |
| AUTH-15 | Shared-space invitation onboarding | NOT STARTED |
| DRY-02 | Autosave drafts | NOT STARTED |
| DRY-03 | Rich or structured text | NOT STARTED |
| DRY-05 | Tags | IN PROGRESS |
| DRY-06 | Voluntary mood labels | IMPLEMENTED |
| DRY-08 | Voice recordings and transcriptions on entries | NOT STARTED |
| DRY-09 | Search and filtering | NOT STARTED |
| DRY-10 | Calendar view | NOT STARTED |
| DRY-11 | Entry history | NOT STARTED |
| DRY-12 | Favourite or pinned entries | NOT STARTED |
| VOX-01 | Record only after explicit action and consent; never in background | NOT STARTED |
| VOX-02 | Secure upload or processing | NOT STARTED |
| VOX-03 | Transcribe; user reviews and edits | NOT STARTED |
| VOX-04 | Optional generated title or draft | NOT STARTED |
| VOX-05 | Save only after approval | NOT STARTED |
| VOX-06 | Audio kept per retention preference | NOT STARTED |
| VOX-07 | Playback where supported | NOT STARTED |
| SPC-06 | Comments or reactions | NOT STARTED |
| SPC-07 | Shared prompts and activities | NOT STARTED |
| SPC-08 | Shared memory search | NOT STARTED |
| SPC-09 | Space settings | NOT STARTED |
| BTW-02 | Shared writing prompts | NOT STARTED |
| BTW-03 | Private and unsent letters saved privately | NOT STARTED |
| BTW-04 | Optional AI letter editing | NOT STARTED |
| BTW-05 | Share only after explicit approval; never auto-send | NOT STARTED |
| BTW-06 | Letter history and status | NOT STARTED |
| UNS-01 | Private unsent letters for hard things, with draft saving | NOT STARTED |
| UNS-02 | Emotional writing prompts | NOT STARTED |
| UNS-03 | AI rewriting and tone adjustment | NOT STARTED |
| UNS-04 | Optional sharing after approval; no pressure to share | NOT STARTED |
| UND-01 | Create and edit cards (communication, appreciation, upset, dislikes, favourites, disagreements, current work, things to understand) | NOT STARTED |
| UND-02 | Choose visibility; share with people or spaces | NOT STARTED |
| UND-03 | Revoke sharing | NOT STARTED |
| UND-04 | AI summary of explicitly shared information only | NOT STARTED |
| UND-05 | Show source and sharing status | NOT STARTED |
| UND-06 | No hidden profiling, diagnosis or emotion assumptions | NOT STARTED |
| LAN-01 | Chronological timeline and memory cards | NOT STARTED |
| LAN-02 | Milestones, including first meetings | NOT STARTED |
| LAN-03 | Anniversary and birthday reminders | NOT STARTED |
| LAN-04 | Old memory resurfacing | NOT STARTED |
| LAN-05 | Date filtering, related entries, photos and media | NOT STARTED |
| FND-05 | Find pictures from a memory | NOT STARTED |
| DAT-01 | Extract birthdays, anniversaries, first meetings, milestones, events as candidates | NOT STARTED |
| DAT-02 | Confirm, reject, edit with source shown | NOT STARTED |
| DAT-03 | Schedule reminders | NOT STARTED |
| DAT-04 | Reminder preferences | NOT STARTED |
| DAT-05 | Upcoming events view; link to source memories | NOT STARTED |
| LIF-01 | Surface upcoming dates and relevant old memories | NOT STARTED |
| LIF-02 | Suggest messages, activities, shared prompts | NOT STARTED |
| LIF-03 | No automatic message, invite or external action | NOT STARTED |
| CMP-02 | Customise appearance, colour, expressions, accessories, animation | NOT STARTED |
| CMP-04 | Voice, if supported | NOT STARTED |
| CMP-06 | Discuss and find memories, summarise, manage dates, suggest actions | NOT STARTED |
| LIV-01 | Online status and last active, configurable | NOT STARTED |
| RIT-01 | Daily and weekly questions, monthly reflections | NOT STARTED |
| RIT-02 | Personal and shared answers; memory from completed activity | NOT STARTED |
| RIT-03 | Optional reminders; control of participation | NOT STARTED |
| NTF-01 | Notify invitations, shared activity, confirmed dates, resurfacing, reminders | NOT STARTED |
| NTF-02 | Preferences and disable; no excess or manipulation | NOT STARTED |
| AGT-02 | Four distinct agents, each with own instructions, tools, permissions, schemas, validation, tests | NOT STARTED |
| AGT-05 | Shared Understanding Agent, shared information only after backend check | NOT STARTED |
| AGT-06 | Life Events Agent; drafts only, no sending | NOT STARTED |
| WFL-02 | Shared card to permitted question; facts separated from suggestions; private diary never read | NOT STARTED |
| WFL-03 | Candidate date, confirm or edit, reminder, resurfacing | NOT STARTED |
| WFL-04 | Letter editing; original recoverable; private until user shares | NOT STARTED |
| MEM-02 | Users edit and correct extracted memories | NOT STARTED |
| API-01 | Modules for auth, profiles, companion, diary, entries, media, voice, spaces, invitations, shared journaling, cards, letters, extraction, retrieval, dates, reminders, notifications, orchestration | NOT STARTED |
| UX-05 | Accessibility, sensible animation, performance | NOT STARTED |
| TST-02 | A cannot read B's private letters | NOT STARTED |
| TST-06 | Cards visible only to authorised recipients | NOT STARTED |
| TST-10 | Unconfirmed dates cannot trigger reminders | NOT STARTED |
| TST-11 | AI letters not sent without explicit action | NOT STARTED |
| TST-13 | Tests for utilities, components, routes, agent tools and schemas, database, permissions, realtime, auth, retrieval, dates, media | NOT STARTED |
| TST-14 | Failure cases: empty, invalid input, network, AI provider, missing env, expired session, duplicate, database, realtime drop | NOT STARTED |
| PHS-04 | Phase 4 remaining capabilities | NOT STARTED |
| HAK-03 | Secondary demo: two accounts, shared diary, shared card used by agent, private diary inaccessible | NOT STARTED |
| CPY-01 | Original stays private and owned by its author | NOT STARTED |
| CPY-02 | Share creates a separate entry in the chosen space, never synchronised | NOT STARTED |
| CPY-03 | Editing or deleting either version never changes the other | NOT STARTED |
| CPY-04 | Owner manages both versions independently | NOT STARTED |
| CPY-05 | Members access only the copy, under space permissions; never the original through it | NOT STARTED |
| CPY-06 | Explicit action and confirmation to share | NOT STARTED |
| CPY-07 | Internal provenance (source ID, sharing metadata), not exposed to members, no access-granting relationship | NOT STARTED |
| CPY-08 | Only approved content copied; no automatic private attachments or sensitive metadata | NOT STARTED |
| CPY-09 | Agents treat the two as separate records with separate permissions | NOT STARTED |
| CPY-10 | Tests that edits, deletions and permission changes cannot expose or modify the other version | NOT STARTED |
| CPY-11 | PROJECT_GUIDE.md and related documents record the decision | IMPLEMENTED |
| LTR-01 | Sender keeps a private original; sending makes an independent copy | NOT STARTED |
| LTR-02 | Recipient cannot access private drafts or originals | NOT STARTED |
| LTR-03 | Attachments copied independently | NOT STARTED |
| LTR-04 | Explicit confirmation to send | NOT STARTED |
| ACD-08 | Understanding Cards deleted with the owner's account | NOT STARTED |
| LTR-05 | Received letter copy survives the sender's account deletion in either choice; original deleted | NOT STARTED |
| LTR-06 | No edit or recall; copy kept after sender leaves | NOT STARTED |
| LTR-07 | Send only to people sharing at least one space | NOT STARTED |
| AUTH-18 | No custom SMTP or templates now; architecture stays ready for them | IMPLEMENTED |
| BOOK-08 | Photos, notes and other media on shared pages | NOT STARTED |
| MED-01 | Videos in private and shared memories | NOT STARTED |
| PPL-12 | Configurable member invitation permissions | NOT STARTED |

## Approved additions (decision 27)

The lists above are the original 267. These 7 are new.

| ID | Requirement | Status |
|---|---|---|
| REM-01 | Recurring reminders | NOT STARTED |
| REM-02 | Link reminders to originating diary entries | NOT STARTED |
| DRY-14 | Link diary entries to people | NOT STARTED |
| REM-03 | Automatic date recognition and reminder suggestions | NOT STARTED |
| REM-04 | Manual date-discovery action (Find dates) | NOT STARTED |
| REM-05 | User approval before creating inferred reminders | NOT STARTED |
| REM-06 | Better event and milestone management | NOT STARTED |
