# Scope

Generated with [the matrix](audit/REQUIREMENTS_MATRIX.md). **293 requirements: the original 267 plus 26 additions. None removed.** "Hackathon" is the intended build order, not a promise; "After" means later, not dropped.

## Hackathon build (220)

| ID | Requirement | Status |
|---|---|---|
| PRC-01 | Read-only inspection before changes; preserve existing work | 1 Verified |
| PRC-02 | Report before and after each meaningful operation; show failures | 3 In progress |
| PRC-03 | Small verifiable stages; approval before destructive, paid or irreversible actions | 3 In progress |
| PRC-04 | Live progress log and decision log with status summary | 3 In progress |
| PRC-05 | Phase and session summaries with exact next steps | 3 In progress |
| PRC-06 | Meaningful commits after verified operations; regular pushes to main; report hash, files, checks, result | 3 In progress |
| PRC-07 | No secrets, env files or sensitive data committed; .gitignore correct | 3 In progress |
| PRC-08 | Run type check, lint, tests before commit; no broken or unverified milestones; no force push | 3 In progress |
| PRC-09 | Safe autopush (decision 21); not started without approval of the tested version | 1 Verified |
| PRC-10 | Traceability maintained; final full audit | 3 In progress |
| PRD-01 | AI is a bridge to human relationships; no dependency, manipulation or guilt | 4 Immediate |
| PRD-02 | Not a generic chatbot or notes app, surveillance or monitoring tool; every feature serves journaling, memory, expression or connection | 4 Immediate |
| AUTH-01 | Supabase Auth only, with the official Next.js App Router SSR integration | 1 Verified |
| AUTH-02 | Email and password registration and login | 1 Verified |
| AUTH-05 | Logout and secure session management; expired sessions handled | 1 Verified |
| AUTH-07 | Protected routes and authenticated server operations; client checks never the only layer | 1 Verified |
| AUTH-08 | Profile created automatically, linked to auth user ID | 1 Verified |
| AUTH-09 | Correct sessions across server and client components | 1 Verified |
| AUTH-10 | Authentication and authorisation tested before diary and agent features | 1 Verified |
| AUTH-13 | Onboarding, understandable without technical knowledge | 4 Immediate |
| AUTH-14 | Companion creation during onboarding | 4 Immediate |
| AUTH-15 | Shared-space invitation onboarding | 4 Immediate |
| DRY-01 | Create, edit, delete private entries | 1 Verified |
| DRY-02 | Autosave drafts | 4 Immediate |
| DRY-04 | Titles, dates, timestamps | 1 Verified |
| DRY-06 | Voluntary mood labels | 2 Unverified |
| DRY-07 | Image attachments | 4 Immediate |
| DRY-08 | Voice recordings and transcriptions on entries | 4 Immediate |
| DRY-13 | Private and explicitly shared states, clear before saving or sharing | 3 In progress |
| VOX-01 | Record only after explicit action and consent; never in background | 4 Immediate |
| VOX-02 | Secure upload or processing | 4 Immediate |
| VOX-03 | Transcribe; user reviews and edits | 4 Immediate |
| VOX-04 | Optional generated title or draft | 4 Immediate |
| VOX-05 | Save only after approval | 4 Immediate |
| VOX-06 | Audio kept per retention preference | 4 Immediate |
| VOX-07 | Playback where supported | 4 Immediate |
| SPC-01 | Create shared space | 2 Unverified |
| SPC-02 | Invite, accept, decline | 2 Unverified |
| SPC-03 | Remove members and manage membership | 2 Unverified |
| SPC-04 | Shared timeline and entries | 4 Immediate |
| SPC-05 | Shared images and attachments | 4 Immediate |
| SPC-08 | Shared memory search | 4 Immediate |
| SPC-10 | Membership permissions; membership never exposes a private diary | 3 In progress |
| BTW-01 | Collaborative journaling with individual contributions | 4 Immediate |
| LAN-03 | Anniversary and birthday reminders | 4 Immediate |
| FND-01 | Natural-language questions over authorised scope | 4 Immediate |
| FND-02 | Semantic search with metadata filtering | 4 Immediate |
| FND-03 | Grounded answer with source entry, date, excerpt, people, relevance and link | 4 Immediate |
| FND-04 | Never invent; say when nothing matches | 4 Immediate |
| FND-05 | Find pictures from a memory | 4 Immediate |
| DAT-01 | Extract birthdays, anniversaries, first meetings, milestones, events as candidates | 4 Immediate |
| DAT-02 | Confirm, reject, edit with source shown | 4 Immediate |
| DAT-03 | Schedule reminders | 4 Immediate |
| DAT-04 | Reminder preferences | 4 Immediate |
| DAT-05 | Upcoming events view; link to source memories | 4 Immediate |
| LIF-01 | Surface upcoming dates and relevant old memories | 4 Immediate |
| LIF-02 | Suggest messages, activities, shared prompts | 4 Immediate |
| LIF-03 | No automatic message, invite or external action | 4 Immediate |
| CMP-01 | Per-user animated companion, not a generic chat window | 4 Immediate |
| CMP-02 | Customise appearance, colour, expressions, accessories, animation | 4 Immediate |
| CMP-03 | Customise name, personality, communication style, interaction preferences | 4 Immediate |
| CMP-04 | Voice, if supported | 4 Immediate |
| CMP-05 | Writing help, organising, reflection, prompts | 4 Immediate |
| CMP-06 | Discuss and find memories, summarise, manage dates, suggest actions | 4 Immediate |
| CMP-07 | Never claims to be human, fosters dependency, guilts, fakes knowledge or leaks others' data | 4 Immediate |
| LIV-01 | Online status and last active, configurable | 4 Immediate |
| LIV-02 | Writing indicator in shared spaces only; never private typing | 4 Immediate |
| LIV-03 | Realtime shared updates and new-entry notice; handles disconnect | 4 Immediate |
| LIV-04 | No emotion inference or engagement pressure | 4 Immediate |
| STK-01 | Next.js App Router, TypeScript, React, Tailwind, modular components | 3 In progress |
| STK-02 | Supabase PostgreSQL, Auth, Storage, Realtime, RLS, pgvector; no Firebase | 4 Immediate |
| STK-03 | Gemini primary; ADK TypeScript preferred; verify packages and models | 3 In progress |
| STK-04 | Cloud Run for agent backend if compatible; Vercel for frontend | 4 Immediate |
| STK-05 | Modular monolith with separated layers | 4 Immediate |
| STK-06 | No unnecessary dependencies or silent stack changes | 3 In progress |
| GCP-01 | Use project dearly-516209 consistently | 3 In progress |
| GCP-02 | Check auth, enabled APIs, Vertex AI API; enable only after billing confirmed | 3 In progress |
| GCP-03 | Redeem credits; verify billing account, linkage, billing path and attribution; keep evidence | 6 Blocked |
| GCP-04 | No unexpected paid services or cost; never assume credits | 3 In progress |
| AGT-01 | Orchestrator: routing, authorised context, output validation, failures, coherent response, tracking | 4 Immediate |
| AGT-02 | Four distinct agents, each with own instructions, tools, permissions, schemas, validation, tests | 4 Immediate |
| AGT-03 | Companion Agent | 4 Immediate |
| AGT-04 | Memory Agent: extract people, places, topics, events, dates; summarise; embed; retrieve; verify; keep source and scope | 4 Immediate |
| AGT-05 | Shared Understanding Agent, shared information only after backend check | 4 Immediate |
| AGT-06 | Life Events Agent; drafts only, no sending | 4 Immediate |
| AGT-07 | Each run: task id, input validation, context, tools, structured output, errors, status, logging, tests | 4 Immediate |
| AGT-08 | Permissions and persistence are deterministic code; model never decides access | 4 Immediate |
| WFL-01 | Voice or text to approved entry, extraction, embeddings, storage with source and permissions, then grounded recall | 4 Immediate |
| WFL-03 | Candidate date, confirm or edit, reminder, resurfacing | 4 Immediate |
| MEM-01 | Extract structured information from approved entries only | 4 Immediate |
| MEM-02 | Users edit and correct extracted memories | 4 Immediate |
| MEM-03 | Delete derived memories, embeddings and caches | 4 Immediate |
| MEM-04 | Create and store embeddings | 4 Immediate |
| DB-01 | All listed tables or a justified alternative | 3 In progress |
| DB-02 | Per table: keys, fields, types, constraints, indexes, ownership, visibility, timestamps, deletion; documented before implementation | 3 In progress |
| DB-03 | UUIDs, created_at and updated_at, migrations in Git, no needless redundancy | 4 Immediate |
| DB-04 | Data boundaries: explicit owners and spaces; derived data and media inherit source access; candidates separate from confirmed; letter states; no secret leakage in logs | 4 Immediate |
| SEC-01 | Private diary readable only by owner and owner's processing | 3 In progress |
| SEC-02 | Shared data only to authorised members | 4 Immediate |
| SEC-03 | RLS on every sensitive table, tested with different users | 3 In progress |
| SEC-04 | Permissions enforced server side before retrieval or model call; not frontend or prompts | 4 Immediate |
| SEC-05 | Secret key server only; independent identity and permission checks when used | 4 Immediate |
| SEC-06 | Private buckets; validate type, size, MIME, owner, scope; signed URLs | 4 Immediate |
| SEC-07 | Prompt-injection defence; entries are data | 4 Immediate |
| SEC-08 | AI cannot change permissions, expose secrets, read unauthorised data, run SQL, send, invent or diagnose | 4 Immediate |
| SEC-10 | Data and account deletion | 4 Immediate |
| SEC-11 | Revoke shared access | 4 Immediate |
| SEC-12 | Input validation and rate limiting | 4 Immediate |
| SEC-13 | Secure sessions, env protection, safe errors, least privilege, CORS, common web vulnerabilities | 4 Immediate |
| SEC-14 | Audit logging | 4 Immediate |
| API-01 | Modules for auth, profiles, companion, diary, entries, media, voice, spaces, invitations, shared journaling, cards, letters, extraction, retrieval, dates, reminders, notifications, orchestration | 4 Immediate |
| API-02 | Server-side privileged operations; validated schemas; consistent errors and status codes; documented contracts | 3 In progress |
| UX-01 | Implement owner's designs faithfully; no independent redesign or new identity | 3 In progress |
| UX-02 | Responsive and mobile layouts | 3 In progress |
| UX-03 | Reusable components, design tokens, clear navigation | 3 In progress |
| UX-04 | Loading, empty, error, success states and form validation | 3 In progress |
| UX-05 | Accessibility, sensible animation, performance | 4 Immediate |
| UX-06 | No dead buttons or mock data posing as real; label incomplete features | 4 Immediate |
| ENV-01 | .env.example with only needed variables and current names | 3 In progress |
| ENV-02 | Explain each credential: why, where from, where to enter, how to verify, when needed; never ask in chat or invent | 3 In progress |
| TST-01 | User A cannot read B's private diary | 1 Verified |
| TST-03 | Members read authorised shared entries | 4 Immediate |
| TST-04 | Non-members cannot access a space | 4 Immediate |
| TST-05 | Revoked members lose access | 4 Immediate |
| TST-07 | Private content never reaches another user's agent | 4 Immediate |
| TST-08 | Retrieval cannot cross permissions | 4 Immediate |
| TST-09 | Deleting a source removes derived embeddings and caches | 4 Immediate |
| TST-10 | Unconfirmed dates cannot trigger reminders | 4 Immediate |
| TST-12 | Uploads cannot bypass access control | 4 Immediate |
| TST-13 | Tests for utilities, components, routes, agent tools and schemas, database, permissions, realtime, auth, retrieval, dates, media | 4 Immediate |
| TST-14 | Failure cases: empty, invalid input, network, AI provider, missing env, expired session, duplicate, database, realtime drop | 4 Immediate |
| TST-15 | Type check, lint, unit, integration, build, browser and permission checks per phase; never report unrun tests | 4 Immediate |
| DOC-01 | PRODUCT_SPEC, SYSTEM_ARCHITECTURE, DATABASE_SCHEMA, AGENT_ARCHITECTURE, SECURITY_MODEL, API_CONTRACTS, TESTING_STRATEGY, IMPLEMENTATION_ROADMAP, DECISION_LOG, PROGRESS_LOG, ENVIRONMENT_SETUP, DEPLOYMENT_GUIDE, HACKATHON_SUBMISSION | 2 Unverified |
| DOC-02 | Documents describe actual implementation and are updated with changes | 3 In progress |
| PHS-00 | Phase 0 inspection | 1 Verified |
| PHS-01 | Phase 1 foundation | 3 In progress |
| PHS-02 | Phase 2 core application | 4 Immediate |
| PHS-03 | Phase 3 AI and memory | 4 Immediate |
| PHS-05 | Phase 5 integration and polish, permission-safe demo data | 4 Immediate |
| DEP-01 | Deploy frontend to Vercel and backend to Cloud Run if required | 4 Immediate |
| DEP-02 | Verify env vars, migrations, auth and AI workflows live | 4 Immediate |
| HAK-01 | README, demo video, submission details by 2026-12-04 23:59 PKT | 4 Immediate |
| HAK-02 | Primary demo: account, memory, companion help, approval, extraction, storage, embeddings, question, retrieval, source link | 4 Immediate |
| ACD-01 | Explicit choice to delete or anonymously retain shared contributions, both explained before confirmation | 4 Immediate |
| ACD-02 | Private diary, companion data and private media deleted | 4 Immediate |
| ACD-03 | Derived memories, embeddings, indexes and caches follow the choice and source permissions | 4 Immediate |
| ACD-04 | Retained contributions expose no private account information | 4 Immediate |
| ACD-05 | Secure, auditable, resumable deletion workflow | 4 Immediate |
| ACD-06 | Ownership, sole-member, placeholder, letter and card edge cases | 4 Immediate |
| LFT-01 | Former member may delete own contributions without regaining access | 4 Immediate |
| LFT-02 | Cannot edit or delete others' contributions; narrow server operation verifying authorship | 4 Immediate |
| LFT-03 | Attachments and derived records handled consistently | 4 Immediate |
| ACD-07 | Removed contributions show "This contribution was removed"; others' comments kept; deleted content never exposed | 4 Immediate |
| ACD-08 | Understanding Cards deleted with the owner's account | 4 Immediate |
| OWN-01 | Owner asked to nominate a successor before deletion; otherwise eligible members invited | 4 Immediate |
| OWN-02 | No ownership transfer without consent | 4 Immediate |
| LFT-04 | Removed members keep the narrow deletion right | 4 Immediate |
| AUTH-16 | Email confirmation off only for development and demo, explicitly; never silently in production | 1 Verified |
| AUTH-17 | Password reset not presented as functional until delivery is configured and tested | 1 Verified |
| AUTH-18 | No custom SMTP or templates now; architecture stays ready for them | 2 Unverified |
| BOOK-01 | Shared diary looks and behaves like an open book with two facing pages, not a chat or post list | 4 Immediate |
| BOOK-02 | Each person's typing appears live to the other, both at once | 4 Immediate |
| BOOK-03 | Separate authorship per page; only the author writes it | 4 Immediate |
| BOOK-04 | Presence and typing indicators only inside the open shared book; never private typing | 4 Immediate |
| BOOK-05 | Autosave and draft recovery | 4 Immediate |
| BOOK-06 | Simultaneous edits and network loss never overwrite or lose text | 4 Immediate |
| BOOK-07 | Saved book history that can be revisited | 4 Immediate |
| BOOK-08 | Photos, notes and other media on shared pages | 4 Immediate |
| BOOK-09 | Optimised for two people; more participants possible later | 4 Immediate |
| BOOK-10 | Removed members stop receiving live writing | 4 Immediate |
| MED-01 | Videos in private and shared memories | 4 Immediate |
| PPL-01 | Add or invite friends and family | 2 Unverified |
| PPL-02 | Several shared spaces and diaries, each with own members, content, memory index and permissions | 3 In progress |
| RET-01 | Distinguish personal memories, shared memories and explicit copies | 4 Immediate |
| RET-02 | Evidence from entries, book pages, photos and descriptions, dates, transcripts, people and places | 4 Immediate |
| RET-03 | Time and order questions: last year, first, last birthday, a given month | 4 Immediate |
| RET-04 | Answers include dates, excerpts and links to authorised originals; nothing invented | 4 Immediate |
| RET-05 | Never another person's private diary through a shared space | 4 Immediate |
| CMP-08 | Companion keeps conversation history; visual companion and backend agent are separate | 4 Immediate |
| BOOK-11 | Spreads created manually at any time; daily ones only suggested, never created empty | 4 Immediate |
| BOOK-12 | Past pages editable, with edited indicator and revision history | 4 Immediate |
| BOOK-13 | Pause live sharing; drafts safe; both see paused state | 4 Immediate |
| BOOK-14 | Live updates are durably saved; refresh or reconnect loses no saved writing | 4 Immediate |
| RET-06 | Add to memories is explicit and reversible; removal excludes content from retrieval | 4 Immediate |
| UX-07 | Keepsake design: ivory paper, muted plum, dusty rose, serif, texture, two-page layout | 3 In progress |
| PPL-03 | Every user has a unique, validated username | 2 Unverified |
| PPL-04 | Search by username shows only appropriate profile information; no private data | 2 Unverified |
| PPL-05 | Send a shared-space invitation; only authorised members | 2 Unverified |
| PPL-06 | Recipient sees pending invitations in Dearly and can accept or decline | 2 Unverified |
| PPL-07 | Membership only after server-validated acceptance; then book access by permission | 2 Unverified |
| PPL-08 | View pending, accepted and declined invitations | 2 Unverified |
| PPL-09 | No duplicate or self invitations | 2 Unverified |
| PPL-10 | Expired, revoked and accepted invitations handled; RLS and tests | 2 Unverified |
| UX-08 | Proper redesign across authentication, home, My Diary, Our Diary, People and companion, per UI_DIRECTION | 3 In progress |
| UX-09 | Avoid template dashboards, excess rounded cards, random gradients, needless decoration, inconsistency and dead buttons | 4 Immediate |
| PPL-11 | Only the space creator invites in the MVP | 2 Unverified |
| PPL-13 | Creator explicitly chooses history access before sending; default none; clearly stated | 2 Unverified |
| BOOK-15 | Participants see shared history with authorship and revision records, within their access | 4 Immediate |
| RET-07 | Retrieval honours history access | 4 Immediate |
| RET-08 | Editing a remembered page requires the author to update memory permission | 4 Immediate |
| REM-01 | Recurring reminders | 4 Immediate |
| REM-02 | Link reminders to originating diary entries | 4 Immediate |
| REM-03 | Automatic date recognition and reminder suggestions | 4 Immediate |
| REM-04 | Manual date-discovery action (Find dates) | 4 Immediate |
| REM-05 | User approval before creating inferred reminders | 4 Immediate |
| REM-06 | Better event and milestone management | 4 Immediate |
| REM-07 | Complete reminders | 4 Immediate |
| REM-08 | Edit reminders | 4 Immediate |
| REM-09 | Delete reminders | 4 Immediate |
| REM-10 | Prevent duplicate reminders | 4 Immediate |
| REM-11 | Create reminders on request in conversation | 4 Immediate |
| REM-12 | Shared reminders | 4 Immediate |
| CMP-09 | Spoken conversation with the companion | 4 Immediate |
| CMP-10 | Personal companion uses the user's own saved diary entries without Add to memories | 4 Immediate |
| BOOK-16 | Shared Memory Agent helps with shared diary writing | 4 Immediate |
| RET-09 | Rediscovery of shared memories | 4 Immediate |
| OWN-04 | Shared-space content is preserved, not deleted automatically, until an export and closure process exists | 4 Immediate |
| OWN-05 | Ownership is never transferred silently or left undefined | 4 Immediate |
| DEP-03 | Close public sign-up on the demo while account deletion is unavailable | 4 Immediate |
| SEC-16 | Clear privacy notice that the Personal AI Companion can access the private diary, shown before the user enables it; companion off until enabled | 3 In progress |

## After the buildathon (73)

| ID | Requirement | Status |
|---|---|---|
| PRD-03 | Serves couples, friends, siblings, parents and children, distant families, individuals | 5 Later |
| AUTH-03 | Email verification | 6 Blocked |
| AUTH-04 | Password recovery and reset | 6 Blocked |
| AUTH-06 | Google OAuth architecture and configuration | 6 Blocked |
| AUTH-11 | User profiles and profile editing | 5 Later |
| AUTH-12 | User preferences | 5 Later |
| DRY-03 | Rich or structured text | 5 Later |
| DRY-05 | Tags | 3 In progress |
| DRY-09 | Search and filtering | 5 Later |
| DRY-10 | Calendar view | 5 Later |
| DRY-11 | Entry history | 5 Later |
| DRY-12 | Favourite or pinned entries | 5 Later |
| SPC-06 | Comments or reactions | 5 Later |
| SPC-07 | Shared prompts and activities | 5 Later |
| SPC-09 | Space settings | 5 Later |
| BTW-02 | Shared writing prompts | 5 Later |
| BTW-03 | Private and unsent letters saved privately | 5 Later |
| BTW-04 | Optional AI letter editing | 5 Later |
| BTW-05 | Share only after explicit approval; never auto-send | 5 Later |
| BTW-06 | Letter history and status | 5 Later |
| UNS-01 | Private unsent letters for hard things, with draft saving | 5 Later |
| UNS-02 | Emotional writing prompts | 5 Later |
| UNS-03 | AI rewriting and tone adjustment | 5 Later |
| UNS-04 | Optional sharing after approval; no pressure to share | 5 Later |
| UND-01 | Create and edit cards (communication, appreciation, upset, dislikes, favourites, disagreements, current work, things to understand) | 5 Later |
| UND-02 | Choose visibility; share with people or spaces | 5 Later |
| UND-03 | Revoke sharing | 5 Later |
| UND-04 | AI summary of explicitly shared information only | 5 Later |
| UND-05 | Show source and sharing status | 5 Later |
| UND-06 | No hidden profiling, diagnosis or emotion assumptions | 5 Later |
| LAN-01 | Chronological timeline and memory cards | 5 Later |
| LAN-02 | Milestones, including first meetings | 5 Later |
| LAN-04 | Old memory resurfacing | 5 Later |
| LAN-05 | Date filtering, related entries, photos and media | 5 Later |
| RIT-01 | Daily and weekly questions, monthly reflections | 5 Later |
| RIT-02 | Personal and shared answers; memory from completed activity | 5 Later |
| RIT-03 | Optional reminders; control of participation | 5 Later |
| NTF-01 | Notify invitations, shared activity, confirmed dates, resurfacing, reminders | 5 Later |
| NTF-02 | Preferences and disable; no excess or manipulation | 5 Later |
| WFL-02 | Shared card to permitted question; facts separated from suggestions; private diary never read | 5 Later |
| WFL-04 | Letter editing; original recoverable; private until user shares | 5 Later |
| SEC-09 | Data export | 5 Later |
| TST-02 | A cannot read B's private letters | 5 Later |
| TST-06 | Cards visible only to authorised recipients | 5 Later |
| TST-11 | AI letters not sent without explicit action | 5 Later |
| PHS-04 | Phase 4 remaining capabilities | 5 Later |
| HAK-03 | Secondary demo: two accounts, shared diary, shared card used by agent, private diary inaccessible | 5 Later |
| CPY-01 | Original stays private and owned by its author | 5 Later |
| CPY-02 | Share creates a separate entry in the chosen space, never synchronised | 5 Later |
| CPY-03 | Editing or deleting either version never changes the other | 5 Later |
| CPY-04 | Owner manages both versions independently | 5 Later |
| CPY-05 | Members access only the copy, under space permissions; never the original through it | 5 Later |
| CPY-06 | Explicit action and confirmation to share | 5 Later |
| CPY-07 | Internal provenance (source ID, sharing metadata), not exposed to members, no access-granting relationship | 5 Later |
| CPY-08 | Only approved content copied; no automatic private attachments or sensitive metadata | 5 Later |
| CPY-09 | Agents treat the two as separate records with separate permissions | 5 Later |
| CPY-10 | Tests that edits, deletions and permission changes cannot expose or modify the other version | 5 Later |
| CPY-11 | PROJECT_GUIDE.md and related documents record the decision | 2 Unverified |
| LTR-01 | Sender keeps a private original; sending makes an independent copy | 5 Later |
| LTR-02 | Recipient cannot access private drafts or originals | 5 Later |
| LTR-03 | Attachments copied independently | 5 Later |
| LTR-04 | Explicit confirmation to send | 5 Later |
| OWN-03 | Safe closure when nobody accepts, preserving export of permitted data | 5 Later |
| LTR-05 | Received letter copy survives the sender's account deletion in either choice; original deleted | 5 Later |
| LTR-06 | No edit or recall; copy kept after sender leaves | 5 Later |
| LTR-07 | Send only to people sharing at least one space | 5 Later |
| PPL-12 | Configurable member invitation permissions | 5 Later |
| DRY-14 | Link diary entries to people | 5 Later |
| DRY-15 | Locations on diary entries | 5 Later |
| DRY-16 | Categories for entries | 5 Later |
| DRY-17 | Suggested tags and organisation | 5 Later |
| UND-07 | AI-generated questions and prompts that help people understand each other | 5 Later |
| SEC-15 | Privacy settings screen | 5 Later |
