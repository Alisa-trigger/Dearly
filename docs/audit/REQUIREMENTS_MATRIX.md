# Requirements matrix (audit, 2026-11-29)

Generated from [REQUIREMENTS_TRACEABILITY.md](../REQUIREMENTS_TRACEABILITY.md), which keeps the evidence. **The original 267 IDs with unchanged wording, plus 26 approved additions: 293.** Source is the section of [MASTER_SPEC.md](../MASTER_SPEC.md); `A` marks a later addition.

`*` marks tables that exist today (`auth.users`, `profiles`, `diaries`, `diary_entries`, and `user_preferences`); all others are planned or awaiting migration. Database, UI and AI columns are given by area. Steps are defined in [AUDIT_REPORT.md](AUDIT_REPORT.md).

| Status | Count |
|---|---|
| 1 Verified | 59 |
| 2 Unverified | 8 |
| 3 In progress | 51 |
| 4 Immediate | 103 |
| 5 Later | 68 |
| 6 Blocked | 4 |
| 7 Missing or omitted | 0 |

## Delivery process (16)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| PRC-01 | 1,20 | Read-only inspection before changes; preserve existing work | Team process | 1 Verified | none | none | none | Report of folder, Git, tools, cloud, env files | Keep covered by tests |
| PRC-02 | 2.1-2.3 | Report before and after each meaningful operation; show failures | Team process | 3 In progress | none | none | none | Every operation has both reports, with actual results | Finish in step 0 |
| PRC-03 | 2.4 | Small verifiable stages; approval before destructive, paid or irreversible actions | Team process | 3 In progress | none | none | none | No such action without approval | Finish in step 0 |
| PRC-04 | 2.5 | Live progress log and decision log with status summary | Team process | 3 In progress | none | none | none | Both updated per operation | Finish in step 0 |
| PRC-05 | 2.6 | Phase and session summaries with exact next steps | Team process | 3 In progress | none | none | none | Delivered at each phase and session end | Finish in step 0 |
| PRC-06 | A,18 | Meaningful commits after verified operations; regular pushes to main; report hash, files, checks, result | Team process | 3 In progress | none | none | none | History matches reports | Finish in step 0 |
| PRC-07 | A,15,18 | No secrets, env files or sensitive data committed; .gitignore correct | Team process | 3 In progress | none | none | none | Ignore check and secret scan before commits | Finish in step 0 |
| PRC-08 | A,18 | Run type check, lint, tests before commit; no broken or unverified milestones; no force push | Team process | 3 In progress | none | none | none | Checks reported per commit | Finish in step 0: No test suite yet |
| PRC-09 | A | Safe autopush (decision 21); not started without approval of the tested version | Team process | 1 Verified | none | none | none | scripts/test-autopush.ps1 passes; owner approves | Keep covered by tests |
| PRC-10 | A | Traceability maintained; final full audit | Team process | 3 In progress | none | none | none | This file current; audit delivered | Finish in step 0 |
| PHS-00 | 16 | Phase 0 inspection | Team process | 1 Verified | none | none | none | Report delivered | Keep covered by tests |
| PHS-01 | 16 | Phase 1 foundation | Team process | 3 In progress | none | none | none | Related rows done | Finish in step 11 |
| PHS-02 | 16 | Phase 2 core application | Team process | 4 Immediate | none | none | none | Real persistence and permissions | Build in step 11 |
| PHS-03 | 16 | Phase 3 AI and memory | Team process | 4 Immediate | none | none | none | Related rows done | Build in step 11 |
| PHS-04 | 16 | Phase 4 remaining capabilities | Team process | 5 Later | none | none | none | Related rows done | Build after the buildathon |
| PHS-05 | 16 | Phase 5 integration and polish, permission-safe demo data | Team process | 4 Immediate | none | none | none | Journeys tested | Build in step 11 |

## Whole product (3)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| PRD-01 | 3 | AI is a bridge to human relationships; no dependency, manipulation or guilt | All | 4 Immediate | none | All screens | Agent instructions | Agent instructions and tests reflect it | Build in step 5 |
| PRD-02 | 3 | Not a generic chatbot or notes app, surveillance or monitoring tool; every feature serves journaling, memory, expression or connection | All | 4 Immediate | none | All screens | Agent instructions | Design review passes | Build in step 5 |
| PRD-03 | 3 | Serves couples, friends, siblings, parents and children, distant families, individuals | All | 5 Later | none | All screens | Agent instructions | Copy and space model do not assume one relationship type | Build after the buildathon |

## People and account (18)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| AUTH-01 | 4.1,A | Supabase Auth only, with the official Next.js App Router SSR integration | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | No other auth provider; @supabase/ssr used | Keep covered by tests |
| AUTH-02 | 4.1,A | Email and password registration and login | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Works against real project | Keep covered by tests |
| AUTH-03 | A | Email verification | Supabase Auth | 6 Blocked | auth.users, profiles* | Auth screens | none | Unverified user cannot enter; link confirms | Free plan email cannot reach arbitrary users; needs custom SMTP. Route kept |
| AUTH-04 | 4.1,A | Password recovery and reset | Supabase Auth | 6 Blocked | auth.users, profiles* | Auth screens | none | Reset link sets new password | Same reason; disabled in UI and action |
| AUTH-05 | 4.1,A | Logout and secure session management; expired sessions handled | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Session cleared; refresh works | Keep covered by tests |
| AUTH-06 | A | Google OAuth architecture and configuration | Supabase Auth | 6 Blocked | auth.users, profiles* | Auth screens | none | Callback route and setup guide; sign-in works once credentials exist | Owner decision until credentials exist; hidden |
| AUTH-07 | 4.1,A | Protected routes and authenticated server operations; client checks never the only layer | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Signed-out requests rejected server side | Keep covered by tests |
| AUTH-08 | A | Profile created automatically, linked to auth user ID | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Trigger creates row on signup | Keep covered by tests |
| AUTH-09 | A | Correct sessions across server and client components | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Both read the same user | Keep covered by tests |
| AUTH-10 | A | Authentication and authorisation tested before diary and agent features | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Auth and RLS tests pass first | Keep covered by tests |
| AUTH-11 | 4.1 | User profiles and profile editing | Supabase Auth | 5 Later | auth.users, profiles* | Auth screens | none | Edits persist | Build after the buildathon |
| AUTH-12 | 4.1 | User preferences | Supabase Auth | 5 Later | auth.users, profiles* | Auth screens | none | Persist and take effect | Build after the buildathon |
| AUTH-13 | 4.1 | Onboarding, understandable without technical knowledge | Supabase Auth | 4 Immediate | auth.users, profiles* | Auth screens | none | New user reaches first entry | Build in step 5 |
| AUTH-14 | 4.1 | Companion creation during onboarding | Supabase Auth | 4 Immediate | auth.users, profiles* | Auth screens | none | Companion saved | Build in step 5 |
| AUTH-15 | 4.1 | Shared-space invitation onboarding | Supabase Auth | 4 Immediate | auth.users, profiles* | Auth screens | none | Invited new user can join | Build in step 1 |
| AUTH-16 | A | Email confirmation off only for development and demo, explicitly; never silently in production | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | Sign-up refused without the flag; page states it | Keep covered by tests |
| AUTH-17 | A | Password reset not presented as functional until delivery is configured and tested | Supabase Auth | 1 Verified | auth.users, profiles* | Auth screens | none | No link; page 404; action refuses | Keep covered by tests |
| AUTH-18 | A | No custom SMTP or templates now; architecture stays ready for them | Supabase Auth | 2 Unverified | auth.users, profiles* | Auth screens | none | Confirm and callback routes retained | Verify live |

## My Diary (18)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| DRY-01 | 4.2 | Create, edit, delete private entries | Web app + database | 1 Verified | diaries*, diary_entries* | /diary | none | Persisted, owner only | Keep covered by tests |
| DRY-02 | 4.2 | Autosave drafts | Web app + database | 4 Immediate | diaries*, diary_entries* | /diary | none | Draft survives reload | Build in step 5 |
| DRY-03 | 4.2 | Rich or structured text | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Formatting persists; rendered safely | Build after the buildathon |
| DRY-04 | 4.2 | Titles, dates, timestamps | Web app + database | 1 Verified | diaries*, diary_entries* | /diary | none | Stored and shown | Keep covered by tests |
| DRY-05 | 4.2 | Tags | Web app + database | 3 In progress | diaries*, diary_entries* | /diary | none | Add, remove, filter | Finish in step 12: Add and remove; filtering not built |
| DRY-06 | 4.2 | Voluntary mood labels | Web app + database | 2 Unverified | diaries*, diary_entries* | /diary | none | Optional; never inferred | Verify live |
| DRY-07 | 4.2 | Image attachments | Web app + database | 4 Immediate | diaries*, diary_entries* | /diary | none | Private upload and view | Build in step 9 |
| DRY-08 | 4.2 | Voice recordings and transcriptions on entries | Web app + database | 4 Immediate | diaries*, diary_entries* | /diary | none | Attached and viewable | Build in step 8 |
| DRY-09 | 4.2 | Search and filtering | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Finds only own entries | Build after the buildathon |
| DRY-10 | 4.2 | Calendar view | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Entries by date | Build after the buildathon |
| DRY-11 | 4.2 | Entry history | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Previous versions viewable | Build after the buildathon |
| DRY-12 | 4.2 | Favourite or pinned entries | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Persisted | Build after the buildathon |
| DRY-13 | 4.2 | Private and explicitly shared states, clear before saving or sharing | Web app + database | 3 In progress | diaries*, diary_entries* | /diary | none | Visibility shown at save and share | Finish in step 0: Private label shown; sharing not built |
| MED-01 | A | Videos in private and shared memories | Storage | 4 Immediate | media tables, storage | Attachments | Optional description | Private upload and playback | Build in step 9 |
| DRY-14 | A | Link diary entries to people | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Add, remove and filter by person; private to the owner | Build after the buildathon |
| DRY-15 | A | Locations on diary entries | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Add, remove and filter; private | Build after the buildathon; depends on DRY-01 |
| DRY-16 | A | Categories for entries | Web app + database | 5 Later | diaries*, diary_entries* | /diary | none | Assign and filter, separate from tags | Build after the buildathon; depends on DRY-01 |
| DRY-17 | A | Suggested tags and organisation | Personal agent | 5 Later | diaries*, diary_entries* | /diary | none | Suggestions only, applied on approval | Build after the buildathon; depends on CMP-10 |

## My Diary and companion (7)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| VOX-01 | 4.3 | Record only after explicit action and consent; never in background | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Mic off until pressed, released after | Build in step 8 |
| VOX-02 | 4.3 | Secure upload or processing | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Private storage, validated | Build in step 8 |
| VOX-03 | 4.3 | Transcribe; user reviews and edits | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Editable transcript | Build in step 8 |
| VOX-04 | 4.3 | Optional generated title or draft | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Optional | Build in step 8 |
| VOX-05 | 4.3 | Save only after approval | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Nothing saved without confirm | Build in step 8 |
| VOX-06 | 4.3 | Audio kept per retention preference | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Delete or keep honoured | Build in step 8 |
| VOX-07 | 4.3 | Playback where supported | Personal agent | 4 Immediate | diary_entry_media, storage | Recorder | Gemini audio | Plays; fallback shown | Build in step 8 |

## People and spaces (23)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| SPC-01 | 4.4 | Create shared space | Web app + database | 1 Verified | shared_spaces, members, invitations | /people, /spaces | none | Creator is owner | Keep covered by tests |
| SPC-02 | 4.4 | Invite, accept, decline | Web app + database | 1 Verified | shared_spaces, members, invitations | /people, /spaces | none | Only invitee can accept | Keep covered by tests |
| SPC-03 | 4.4 | Remove members and manage membership | Web app + database | 1 Verified | shared_spaces, members, invitations | /people, /spaces | none | Removed member loses access | Keep covered by tests |
| SPC-04 | 4.4 | Shared timeline and entries | Web app + database | 4 Immediate | shared_spaces, members, invitations | /people, /spaces | none | Members only | Build in step 3 |
| SPC-05 | 4.4 | Shared images and attachments | Web app + database | 4 Immediate | shared_spaces, members, invitations | /people, /spaces | none | Members only | Build in step 9 |
| SPC-06 | 4.4 | Comments or reactions | Web app + database | 5 Later | shared_spaces, members, invitations | /people, /spaces | none | Members only | Build after the buildathon |
| SPC-07 | 4.4 | Shared prompts and activities | Web app + database | 5 Later | shared_spaces, members, invitations | /people, /spaces | none | Visible to members | Build after the buildathon |
| SPC-08 | 4.4 | Shared memory search | Web app + database | 1 Verified | shared_spaces, members, invitations | /people, /spaces | none | Scoped to space | Keep covered by tests |
| SPC-09 | 4.4 | Space settings | Web app + database | 5 Later | shared_spaces, members, invitations | /people, /spaces | none | Permissioned changes | Build after the buildathon |
| SPC-10 | 4.4 | Membership permissions; membership never exposes a private diary | Web app + database | 1 Verified | shared_spaces, members, invitations | /people, /spaces | none | RLS tests pass | Keep covered by tests |
| PPL-01 | A | Add or invite friends and family | Database + server | 1 Verified | profiles.username, invitations | /people | none | Invitation by username accepted by the intended person; link invites later | Keep covered by tests |
| PPL-02 | A | Several shared spaces and diaries, each with own members, content, memory index and permissions | Database + server | 3 In progress | profiles.username, invitations | /people | none | No cross-space access | Finish in step 6: Spaces and members; books and memory not built |
| PPL-03 | A | Every user has a unique, validated username | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T1 | Keep covered by tests |
| PPL-04 | A | Search by username shows only appropriate profile information; no private data | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T2, T3 | Keep covered by tests |
| PPL-05 | A | Send a shared-space invitation; only authorised members | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T5 | Keep covered by tests |
| PPL-06 | A | Recipient sees pending invitations in Dearly and can accept or decline | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T7 | Keep covered by tests |
| PPL-07 | A | Membership only after server-validated acceptance; then book access by permission | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T6, T8 | Keep covered by tests |
| PPL-08 | A | View pending, accepted and declined invitations | Database + server | 1 Verified | profiles.username, invitations | /people | none | Lists match database | Keep covered by tests |
| PPL-09 | A | No duplicate or self invitations | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T4 | Keep covered by tests |
| PPL-10 | A | Expired, revoked and accepted invitations handled; RLS and tests | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T9 to T12 | Keep covered by tests |
| PPL-11 | A | Only the space creator invites in the MVP | Database + server | 1 Verified | profiles.username, invitations | /people | none | INV-T5 | Keep covered by tests |
| PPL-12 | A | Configurable member invitation permissions | Database + server | 5 Later | profiles.username, invitations | /people | none | Creator can allow members | Build after the buildathon |
| PPL-13 | A | Creator explicitly chooses history access before sending; default none; clearly stated | Database + server | 1 Verified | profiles.username, invitations | /people | none | HIS-T1 to T4 | Keep covered by tests |

## Letters and shared writing (6)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| BTW-01 | 4.5 | Collaborative journaling with individual contributions | Personal agent | 1 Verified | letters, sent_letters | Letters | Optional rewrite | Each contribution attributed; edit own only | Keep covered by tests |
| BTW-02 | 4.5 | Shared writing prompts | Personal agent | 5 Later | letters, sent_letters | Letters | Optional rewrite | Usable in a space | Build after the buildathon |
| BTW-03 | 4.5 | Private and unsent letters saved privately | Personal agent | 5 Later | letters, sent_letters | Letters | Optional rewrite | Owner only | Build after the buildathon |
| BTW-04 | 4.5 | Optional AI letter editing | Personal agent | 5 Later | letters, sent_letters | Letters | Optional rewrite | User chooses | Build after the buildathon |
| BTW-05 | 4.5 | Share only after explicit approval; never auto-send | Personal agent | 5 Later | letters, sent_letters | Letters | Optional rewrite | No send path without user action | Build after the buildathon |
| BTW-06 | 4.5 | Letter history and status | Personal agent | 5 Later | letters, sent_letters | Letters | Optional rewrite | States and versions visible | Build after the buildathon |

## Letters (11)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| UNS-01 | 4.6 | Private unsent letters for hard things, with draft saving | Personal agent | 5 Later | letters, letter_versions | Letters | Rewrite, tone | Private by default | Build after the buildathon |
| UNS-02 | 4.6 | Emotional writing prompts | Personal agent | 5 Later | letters, letter_versions | Letters | Rewrite, tone | Optional | Build after the buildathon |
| UNS-03 | 4.6 | AI rewriting and tone adjustment | Personal agent | 5 Later | letters, letter_versions | Letters | Rewrite, tone | Original stays recoverable | Build after the buildathon |
| UNS-04 | 4.6 | Optional sharing after approval; no pressure to share | Personal agent | 5 Later | letters, letter_versions | Letters | Rewrite, tone | No nudging to share | Build after the buildathon |
| LTR-01 | A | Sender keeps a private original; sending makes an independent copy | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T2, T4 | Build after the buildathon |
| LTR-02 | A | Recipient cannot access private drafts or originals | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T3, T5 | Build after the buildathon |
| LTR-03 | A | Attachments copied independently | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T6 | Build after the buildathon |
| LTR-04 | A | Explicit confirmation to send | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T1, T7, T8 | Build after the buildathon |
| LTR-05 | A | Received letter copy survives the sender's account deletion in either choice; original deleted | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T9 to T12, T15 | Build after the buildathon |
| LTR-06 | A | No edit or recall; copy kept after sender leaves | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T13, T14 | Build after the buildathon |
| LTR-07 | A | Send only to people sharing at least one space | Database + server | 5 Later | letters, sent_letters, provenance | Letters | none | LTR-T7, T14 | Build after the buildathon |

## Understanding Cards (7)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| UND-01 | 4.7 | Create and edit cards (communication, appreciation, upset, dislikes, favourites, disagreements, current work, things to understand) | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Persisted | Build after the buildathon |
| UND-02 | 4.7 | Choose visibility; share with people or spaces | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Only recipients read | Build after the buildathon |
| UND-03 | 4.7 | Revoke sharing | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Access ends immediately | Build after the buildathon |
| UND-04 | 4.7 | AI summary of explicitly shared information only | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Private cards excluded | Build after the buildathon |
| UND-05 | 4.7 | Show source and sharing status | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Visible on card and answer | Build after the buildathon |
| UND-06 | 4.7 | No hidden profiling, diagnosis or emotion assumptions | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Instructions and tests | Build after the buildathon |
| UND-07 | A | AI-generated questions and prompts that help people understand each other | Shared Memory agent | 5 Later | understanding_cards, shares | Cards | Summary of shared cards | Optional; no profiling; uses no private diary of another person | Build after the buildathon; depends on UND-01 |

## Memory rediscovery (5)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| LAN-01 | 4.8 | Chronological timeline and memory cards | Personal agent | 5 Later | memories, important_dates | Timeline | Related memories | Ordered, authorised only | Build after the buildathon |
| LAN-02 | 4.8 | Milestones, including first meetings | Personal agent | 5 Later | memories, important_dates | Timeline | Related memories | Shown on timeline | Build after the buildathon |
| LAN-03 | 4.8 | Anniversary and birthday reminders | Personal agent | 4 Immediate | memories, important_dates | Timeline | Related memories | From confirmed dates | Build in step 7 |
| LAN-04 | 4.8 | Old memory resurfacing | Personal agent | 5 Later | memories, important_dates | Timeline | Related memories | Respects preferences | Build after the buildathon |
| LAN-05 | 4.8 | Date filtering, related entries, photos and media | Personal agent | 5 Later | memories, important_dates | Timeline | Related memories | Works with permissions | Build after the buildathon |

## Memory system (18)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| FND-01 | 4.9 | Natural-language questions over authorised scope | Personal and Shared Memory agents | 1 Verified | memories, embeddings | Companion | Retrieval, embeddings | Example questions answered | Keep covered by tests |
| FND-02 | 4.9 | Semantic search with metadata filtering | Personal and Shared Memory agents | 4 Immediate | memories, embeddings | Companion | Retrieval, embeddings | pgvector plus filters | Build in step 4 |
| FND-03 | 4.9 | Grounded answer with source entry, date, excerpt, people, relevance and link | Personal and Shared Memory agents | 3 In progress | memories, embeddings | Companion | Retrieval, embeddings | All six shown | Finish in step 4: Source, date, excerpt, link shown; people and relevance not yet |
| FND-04 | 4.9 | Never invent; say when nothing matches | Personal and Shared Memory agents | 1 Verified | memories, embeddings | Companion | Retrieval, embeddings | No-match test passes | Keep covered by tests |
| FND-05 | 4.9 | Find pictures from a memory | Personal and Shared Memory agents | 4 Immediate | memories, embeddings | Companion | Retrieval, embeddings | Returns source media | Build in step 9 |
| MEM-01 | 8A | Extract structured information from approved entries only | Personal and Shared Memory agents | 4 Immediate | memories, sources, embeddings, consents | Add to memories | Extraction, embeddings | Unapproved never processed | Build in step 4 |
| MEM-02 | 10 | Users edit and correct extracted memories | Personal and Shared Memory agents | 4 Immediate | memories, sources, embeddings, consents | Add to memories | Extraction, embeddings | Corrections persist | Build in step 4 |
| MEM-03 | 10 | Delete derived memories, embeddings and caches | Personal and Shared Memory agents | 4 Immediate | memories, sources, embeddings, consents | Add to memories | Extraction, embeddings | SEC test 9 | Build in step 4 |
| MEM-04 | 5,8A | Create and store embeddings | Personal and Shared Memory agents | 4 Immediate | memories, sources, embeddings, consents | Add to memories | Extraction, embeddings | Vector stored with source | Build in step 4 |
| RET-01 | A | Distinguish personal memories, shared memories and explicit copies | Personal and Shared Memory agents | 4 Immediate | memories, sources, consents | Companion | Retrieval | Separate scope and source | Build in step 4 |
| RET-02 | A | Evidence from entries, book pages, photos and descriptions, dates, transcripts, people and places | Personal and Shared Memory agents | 4 Immediate | memories, sources, consents | Companion | Retrieval | Each source type retrievable | Build in step 4 |
| RET-03 | A | Time and order questions: last year, first, last birthday, a given month | Personal and Shared Memory agents | 4 Immediate | memories, sources, consents | Companion | Retrieval | Example questions pass | Build in step 4 |
| RET-04 | A | Answers include dates, excerpts and links to authorised originals; nothing invented | Personal and Shared Memory agents | 1 Verified | memories, sources, consents | Companion | Retrieval | Citation check; no-match case | Keep covered by tests |
| RET-05 | A | Never another person's private diary through a shared space | Personal and Shared Memory agents | 1 Verified | memories, sources, consents | Companion | Retrieval | Two-account test | Keep covered by tests |
| RET-06 | A | Add to memories is explicit and reversible; removal excludes content from retrieval | Personal and Shared Memory agents | 1 Verified | memories, sources, consents | Companion | Retrieval | Revoked content never returned | Keep covered by tests |
| RET-07 | A | Retrieval honours history access | Personal and Shared Memory agents | 1 Verified | memories, sources, consents | Companion | Retrieval | HIS-T6 | Keep covered by tests |
| RET-08 | A | Editing a remembered page requires the author to update memory permission | Personal and Shared Memory agents | 1 Verified | memories, sources, consents | Companion | Retrieval | Old and new text not retrievable until updated | Keep covered by tests |
| RET-09 | A | Rediscovery of shared memories | Shared Memory agent | 4 Immediate | memories, sources, consents | Companion | Retrieval | Only consented content the member may read | Build in step 6; depends on RET-06 |

## Dates and reminders (17)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| DAT-01 | 4.10 | Extract birthdays, anniversaries, first meetings, milestones, events as candidates | Personal and Shared Memory agents | 3 In progress | date_candidates, important_dates, reminders | Dates | Date extraction | Candidates, not facts | Finish in step 7: Suggestions only; saving and reminders not built |
| DAT-02 | 4.10 | Confirm, reject, edit with source shown | Personal and Shared Memory agents | 4 Immediate | date_candidates, important_dates, reminders | Dates | Date extraction | State persists | Build in step 7 |
| DAT-03 | 4.10 | Schedule reminders | Scheduler + personal agent | 4 Immediate | date_candidates, important_dates, reminders | Dates | Date extraction | Fire at due time | Build in step 7 |
| DAT-04 | 4.10 | Reminder preferences | Scheduler + personal agent | 4 Immediate | date_candidates, important_dates, reminders | Dates | Date extraction | Honoured | Build in step 7 |
| DAT-05 | 4.10 | Upcoming events view; link to source memories | Personal and Shared Memory agents | 4 Immediate | date_candidates, important_dates, reminders | Dates | Date extraction | Confirmed only | Build in step 7 |
| REM-01 | A | Recurring reminders | Personal and Shared Memory agents | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Repeats on schedule across time zones; stoppable | Build in step 7 |
| REM-02 | A | Link reminders to originating diary entries | Personal and Shared Memory agents | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Link opens the entry; visible only to those who may read it | Build in step 7 |
| REM-03 | A | Automatic date recognition and reminder suggestions | Personal and Shared Memory agents | 3 In progress | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Suggestions only; consent rules respected | Finish in step 7: Suggestions only; saving and reminders not built |
| REM-04 | A | Manual date-discovery action (Find dates) | Personal and Shared Memory agents | 1 Verified | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Runs on request for the chosen entry | Keep covered by tests |
| REM-05 | A | User approval before creating inferred reminders | Personal and Shared Memory agents | 3 In progress | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | No reminder or date saved without confirmation | Finish in step 7: Suggestions only; saving and reminders not built |
| REM-06 | A | Better event and milestone management | Personal and Shared Memory agents | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Create, edit, delete, list upcoming and past | Build in step 7 |
| REM-07 | A | Complete reminders | Web app + database | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Completed state persists; no further alerts | Build in step 7; depends on DAT-03 |
| REM-08 | A | Edit reminders | Web app + database | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Changes apply to later occurrences | Build in step 7; depends on DAT-03 |
| REM-09 | A | Delete reminders | Web app + database | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Removed, including future repeats | Build in step 7; depends on DAT-03 |
| REM-10 | A | Prevent duplicate reminders | Database | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Same event cannot be added twice | Build in step 7; depends on DAT-03 |
| REM-11 | A | Create reminders on request in conversation | Personal agent | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Confirmed before saving | Build in step 7; depends on CMP-05, DAT-03 |
| REM-12 | A | Shared reminders | Shared Memory agent | 4 Immediate | reminders, important_dates, entry links | Reminders, Find dates | Date recognition | Members of the space only; history rules apply | Build in step 7; depends on SPC-01, DAT-03 |

## Dates and rediscovery (3)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| LIF-01 | 4.11 | Surface upcoming dates and relevant old memories | Personal and Shared Memory agents | 4 Immediate | important_dates, memories | Home, companion | Suggestions | Source shown | Build in step 7 |
| LIF-02 | 4.11 | Suggest messages, activities, shared prompts | Personal and Shared Memory agents | 4 Immediate | important_dates, memories | Home, companion | Suggestions | Optional and dismissible | Build in step 7 |
| LIF-03 | 4.11 | No automatic message, invite or external action | Personal and Shared Memory agents | 4 Immediate | important_dates, memories | Home, companion | Suggestions | No such path | Build in step 7 |

## Personal companion (10)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| CMP-01 | 4.12 | Per-user animated companion, not a generic chat window | Personal agent | 4 Immediate | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Own animated presence | Build in step 5 |
| CMP-02 | 4.12 | Customise appearance, colour, expressions, accessories, animation | Personal agent | 4 Immediate | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Persisted and rendered | Build in step 5 |
| CMP-03 | 4.12 | Customise name, personality, communication style, interaction preferences | Personal agent | 4 Immediate | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Changes behaviour | Build in step 5 |
| CMP-04 | 4.12 | Voice, if supported | Personal agent | 4 Immediate | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Optional | Build in step 8 |
| CMP-05 | 4.12 | Writing help, organising, reflection, prompts | Personal agent | 3 In progress | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Uses only authorised content | Finish in step 5: Chat only; writing help not separately tested |
| CMP-06 | 4.12 | Discuss and find memories, summarise, manage dates, suggest actions | Personal agent | 3 In progress | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Routed to correct agent | Finish in step 5: Chat only; writing help not separately tested |
| CMP-07 | 4.12 | Never claims to be human, fosters dependency, guilts, fakes knowledge or leaks others' data | Personal agent | 3 In progress | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Tests | Finish in step 5: Chat only; writing help not separately tested |
| CMP-08 | A | Companion keeps conversation history; visual companion and backend agent are separate | Personal agent | 4 Immediate | companion_profiles, agent_conversations, messages | Companion | Gemini chat | History persists; avatar has no access of its own | Build in step 5 |
| CMP-09 | A | Spoken conversation with the companion | Personal agent | 4 Immediate | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Voice in and a typed or spoken reply | Build in step 8; depends on VOX-03 |
| CMP-10 | A | Personal companion uses the user's own saved diary entries without Add to memories | Personal agent | 1 Verified | companion_profiles, agent_conversations, messages | Companion | Gemini chat | Own entries only; drafts excluded; deleted entries excluded | Keep covered by tests; depends on DRY-01, MEM-04 |

## Our Diary (20)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| LIV-01 | 4.13 | Online status and last active, configurable | Realtime | 4 Immediate | page_presence | Open book | none | Can be disabled | Build in step 3 |
| LIV-02 | 4.13 | Writing indicator in shared spaces only; never private typing | Realtime | 1 Verified | page_presence | Open book | none | No private signal sent | Keep covered by tests |
| LIV-03 | 4.13 | Realtime shared updates and new-entry notice; handles disconnect | Realtime | 1 Verified | page_presence | Open book | none | Members only | Keep covered by tests |
| LIV-04 | 4.13 | No emotion inference or engagement pressure | Realtime | 2 Unverified | page_presence | Open book | none | Review | Verify live: Not specifically exercised in a browser |
| BOOK-01 | A | Shared diary looks and behaves like an open book with two facing pages, not a chat or post list | Realtime + database | 3 In progress | books, spreads, pages, updates, drafts, revisions | Open book | none | Owner approves the screen; both see the same spread | Finish in step 3: Awaiting owner approval of the screen |
| BOOK-02 | A | Each person's typing appears live to the other, both at once | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | Two-browser test | Keep covered by tests |
| BOOK-03 | A | Separate authorship per page; only the author writes it | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | RLS and channel tests | Keep covered by tests |
| BOOK-04 | A | Presence and typing indicators only inside the open shared book; never private typing | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | No signal from private pages | Keep covered by tests |
| BOOK-05 | A | Autosave and draft recovery | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | Reload and crash keep text | Keep covered by tests |
| BOOK-06 | A | Simultaneous edits and network loss never overwrite or lose text | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | Disconnect, reorder and two-device tests | Keep covered by tests |
| BOOK-07 | A | Saved book history that can be revisited | Realtime + database | 2 Unverified | books, spreads, pages, updates, drafts, revisions | Open book | none | Earlier spreads open in order | Verify live: Not specifically exercised in a browser |
| BOOK-08 | A | Photos, notes and other media on shared pages | Realtime + database | 3 In progress | books, spreads, pages, updates, drafts, revisions | Open book | none | Members only | Finish in step 9: Storage rules tested; upload screen not built; corrective migration pending |
| BOOK-09 | A | Optimised for two people; more participants possible later | Realtime + database | 2 Unverified | books, spreads, pages, updates, drafts, revisions | Open book | none | Schema has no two-person limit | Verify live: Not specifically exercised in a browser |
| BOOK-10 | A | Removed members stop receiving live writing | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | Removal during a live session | Keep covered by tests |
| BOOK-11 | A | Spreads created manually at any time; daily ones only suggested, never created empty | Realtime + database | 2 Unverified | books, spreads, pages, updates, drafts, revisions | Open book | none | No row without a user action | Verify live: Not specifically exercised in a browser |
| BOOK-12 | A | Past pages editable, with edited indicator and revision history | Realtime + database | 3 In progress | books, spreads, pages, updates, drafts, revisions | Open book | none | Edited indicator; both participants see revisions | Finish in step 3: History kept per session; filled history view not browser tested |
| BOOK-13 | A | Pause live sharing; drafts safe; both see paused state | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | Nothing delivered while paused; draft survives reload | Keep covered by tests |
| BOOK-14 | A | Live updates are durably saved; refresh or reconnect loses no saved writing | Realtime + database | 1 Verified | books, spreads, pages, updates, drafts, revisions | Open book | none | Kill and reload tests | Keep covered by tests |
| BOOK-15 | A | Participants see shared history with authorship and revision records, within their access | Realtime + database | 3 In progress | books, spreads, pages, updates, drafts, revisions | Open book | none | HIS-T5 | Finish in step 3: History kept per session; filled history view not browser tested |
| BOOK-16 | A | Shared Memory Agent helps with shared diary writing | Shared Memory agent | 4 Immediate | books, spreads, pages, updates, drafts, revisions | Open book | none | Suggests only; never writes a page | Build in step 6; depends on BOOK-02, AGT-04 |

## Meaningful interactions (3)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| RIT-01 | 4.14 | Daily and weekly questions, monthly reflections | Shared Memory agent | 5 Later | shared_prompts, responses | Questions | Optional prompts | Delivered on schedule | Build after the buildathon |
| RIT-02 | 4.14 | Personal and shared answers; memory from completed activity | Shared Memory agent | 5 Later | shared_prompts, responses | Questions | Optional prompts | Correct visibility | Build after the buildathon |
| RIT-03 | 4.14 | Optional reminders; control of participation | Shared Memory agent | 5 Later | shared_prompts, responses | Questions | Optional prompts | Can opt out | Build after the buildathon |

## Supporting (2)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| NTF-01 | 4.15 | Notify invitations, shared activity, confirmed dates, resurfacing, reminders | Web app + database | 5 Later | notifications | Notifications | none | Created for each type | Build after the buildathon |
| NTF-02 | 4.15 | Preferences and disable; no excess or manipulation | Web app + database | 5 Later | notifications | Notifications | none | Honoured | Build after the buildathon |

## Infrastructure (18)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| STK-01 | 5 | Next.js App Router, TypeScript, React, Tailwind, modular components | Platform | 3 In progress | as designed | none | Gemini, ADK | Production build passes | Finish in step 4: Feature components not built |
| STK-02 | 5 | Supabase PostgreSQL, Auth, Storage, Realtime, RLS, pgvector; no Firebase | Platform | 4 Immediate | as designed | none | Gemini, ADK | In use | Build in step 4 |
| STK-03 | 5 | Gemini primary; ADK TypeScript preferred; verify packages and models | Platform | 3 In progress | as designed | none | Gemini, ADK | Verified by a real call | Finish in step 4: Google SDK, not ADK; injection not specifically tested |
| STK-04 | 5 | Cloud Run for agent backend if compatible; Vercel for frontend | Platform | 4 Immediate | as designed | none | Gemini, ADK | Deployed or reasoned alternative | Build in step 4 |
| STK-05 | 5,19 | Modular monolith with separated layers | Platform | 4 Immediate | as designed | none | Gemini, ADK | No business logic in UI | Build in step 4 |
| STK-06 | 19 | No unnecessary dependencies or silent stack changes | Platform | 3 In progress | as designed | none | Gemini, ADK | Changes logged and approved | Finish in step 4 |
| GCP-01 | 6 | Use project dearly-516209 consistently | Google Cloud | 3 In progress | none | none | Vertex AI | CLI and config match | Finish in step 4: Test calls use dearly-516209 |
| GCP-02 | 6 | Check auth, enabled APIs, Vertex AI API; enable only after billing confirmed | Google Cloud | 3 In progress | none | none | Vertex AI | Recorded | Finish in step 4: Vertex AI and Cloud Run APIs enabled; billing link not readable by API |
| GCP-03 | 6,17 | Redeem credits; verify billing account, linkage, billing path and attribution; keep evidence | Google Cloud | 6 Blocked | none | none | Vertex AI | Evidence recorded | Owner reports billing connected; credits unverified |
| GCP-04 | 6,2.4 | No unexpected paid services or cost; never assume credits | Google Cloud | 3 In progress | none | none | Vertex AI | No unapproved spend | Finish in step 4 |
| DB-01 | 9 | All listed tables or a justified alternative | Database | 3 In progress | all tables | none | none | Migrations cover every entity | Finish in step 1: 4 tables written |
| DB-02 | 9 | Per table: keys, fields, types, constraints, indexes, ownership, visibility, timestamps, deletion; documented before implementation | Database | 3 In progress | all tables | none | none | DATABASE_SCHEMA complete | Finish in step 1 |
| DB-03 | 9 | UUIDs, created_at and updated_at, migrations in Git, no needless redundancy | Database | 4 Immediate | all tables | none | none | Review | Build in step 1 |
| DB-04 | 9 | Data boundaries: explicit owners and spaces; derived data and media inherit source access; candidates separate from confirmed; letter states; no secret leakage in logs | Database | 4 Immediate | all tables | none | none | Constraints and tests | Build in step 1 |
| API-01 | 11 | Modules for auth, profiles, companion, diary, entries, media, voice, spaces, invitations, shared journaling, cards, letters, extraction, retrieval, dates, reminders, notifications, orchestration | Web app | 4 Immediate | none | none | none | Each exists | Build in step 4 |
| API-02 | 11 | Server-side privileged operations; validated schemas; consistent errors and status codes; documented contracts | Web app | 3 In progress | none | none | none | Contracts match code | Finish in step 4 |
| ENV-01 | 15 | .env.example with only needed variables and current names | Configuration | 3 In progress | none | none | none | Matches code | Finish in step 1: Code needed |
| ENV-02 | 15 | Explain each credential: why, where from, where to enter, how to verify, when needed; never ask in chat or invent | Configuration | 3 In progress | none | none | none | ENVIRONMENT_SETUP complete | Finish in step 1 |

## AI architecture (8)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| AGT-01 | 7.1 | Orchestrator: routing, authorised context, output validation, failures, coherent response, tracking | Personal and Shared Memory agents | 4 Immediate | agent_runs | Companion | ADK, Gemini | Routing tests | Build in step 4 |
| AGT-02 | 7 | Four distinct agents, each with own instructions, tools, permissions, schemas, validation, tests | Personal and Shared Memory agents | 3 In progress | agent_runs | Companion | ADK, Gemini | Per-agent tests | Finish in step 4: Two logical agents working; Understanding Cards and events not built |
| AGT-03 | 7.2 | Companion Agent | Personal and Shared Memory agents | 3 In progress | agent_runs | Companion | ADK, Gemini | Meets §7.2 | Finish in step 5: Chat only; writing help not separately tested |
| AGT-04 | 7.3 | Memory Agent: extract people, places, topics, events, dates; summarise; embed; retrieve; verify; keep source and scope | Personal and Shared Memory agents | 3 In progress | agent_runs | Companion | ADK, Gemini | Meets §7.3 | Finish in step 4: No embeddings, extraction or run records yet |
| AGT-05 | 7.4 | Shared Understanding Agent, shared information only after backend check | Personal and Shared Memory agents | 4 Immediate | agent_runs | Companion | ADK, Gemini | Meets §7.4 | Build in step 6 |
| AGT-06 | 7.5 | Life Events Agent; drafts only, no sending | Personal and Shared Memory agents | 4 Immediate | agent_runs | Companion | ADK, Gemini | Meets §7.5 | Build in step 7 |
| AGT-07 | 7.6 | Each run: task id, input validation, context, tools, structured output, errors, status, logging, tests | Personal and Shared Memory agents | 3 In progress | agent_runs | Companion | ADK, Gemini | agent_runs row per run | Finish in step 4: No embeddings, extraction or run records yet |
| AGT-08 | 7.6 | Permissions and persistence are deterministic code; model never decides access | Personal and Shared Memory agents | 1 Verified | agent_runs | Companion | ADK, Gemini | Access resolved before model call | Keep covered by tests |

## End-to-end journey (4)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| WFL-01 | 8A | Voice or text to approved entry, extraction, embeddings, storage with source and permissions, then grounded recall | Personal and Shared Memory agents | 4 Immediate | several | several | Gemini | All 13 steps and recall work | Build in step 4 |
| WFL-02 | 8B | Shared card to permitted question; facts separated from suggestions; private diary never read | Personal and Shared Memory agents | 5 Later | several | several | Gemini | Two-account test | Build after the buildathon |
| WFL-03 | 8C | Candidate date, confirm or edit, reminder, resurfacing | Personal and Shared Memory agents | 4 Immediate | several | several | Gemini | End to end | Build in step 7 |
| WFL-04 | 8D | Letter editing; original recoverable; private until user shares | Personal and Shared Memory agents | 5 Later | several | several | Gemini | End to end | Build after the buildathon |

## Security and privacy (16)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| SEC-01 | 10 | Private diary readable only by owner and owner's processing | Database + server | 3 In progress | RLS, audit_logs | Consent and errors | Tool limits | Tests 1, 7 | Finish in step 4: Agent processing not built |
| SEC-02 | 10 | Shared data only to authorised members | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Tests 3-6 | Build in step 1 |
| SEC-03 | 10,A | RLS on every sensitive table, tested with different users | Database + server | 3 In progress | RLS, audit_logs | Consent and errors | Tool limits | Policy tests pass | Finish in step 1: 4 tables so far |
| SEC-04 | 10 | Permissions enforced server side before retrieval or model call; not frontend or prompts | Database + server | 3 In progress | RLS, audit_logs | Consent and errors | Tool limits | Tests | Finish in step 4: Google SDK, not ADK; injection not specifically tested |
| SEC-05 | 10,11,A | Secret key server only; independent identity and permission checks when used | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Bundle contains no secret | Build in step 1 |
| SEC-06 | 10 | Private buckets; validate type, size, MIME, owner, scope; signed URLs | Database + server | 3 In progress | RLS, audit_logs | Consent and errors | Tool limits | Test 12 | Finish in step 9: Storage rules tested; upload screen not built; corrective migration pending |
| SEC-07 | 10 | Prompt-injection defence; entries are data | Database + server | 3 In progress | RLS, audit_logs | Consent and errors | Tool limits | Injection tests | Finish in step 4: Google SDK, not ADK; injection not specifically tested |
| SEC-08 | 10 | AI cannot change permissions, expose secrets, read unauthorised data, run SQL, send, invent or diagnose | Database + server | 3 In progress | RLS, audit_logs | Consent and errors | Tool limits | Tool allow-lists and tests | Finish in step 4: Google SDK, not ADK; injection not specifically tested |
| SEC-09 | 10 | Data export | Database + server | 5 Later | RLS, audit_logs | Consent and errors | Tool limits | User downloads own data | Later by decision 27 |
| SEC-10 | 10 | Data and account deletion | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Cascades verified | Build in step 10 |
| SEC-11 | 10 | Revoke shared access | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Immediate | Build in step 1 |
| SEC-12 | 10 | Input validation and rate limiting | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Rejects bad and excess requests | Build in step 1 |
| SEC-13 | 10 | Secure sessions, env protection, safe errors, least privilege, CORS, common web vulnerabilities | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Security review | Build in step 1 |
| SEC-14 | 10 | Audit logging | Database + server | 4 Immediate | RLS, audit_logs | Consent and errors | Tool limits | Sensitive actions recorded | Build in step 10 |
| SEC-15 | A | Privacy settings screen | Database + server | 5 Later | RLS, audit_logs | Consent and errors | Tool limits | Shows and changes sharing and AI consent | Build after the buildathon; depends on RET-06 |
| SEC-16 | A | Clear privacy notice that the Personal AI Companion can access the private diary, shown before the user enables it; companion off until enabled | Database + server | 1 Verified | RLS, audit_logs | Consent and errors | Tool limits | Notice precedes an explicit enable action; no diary processing before it | Keep covered by tests |

## Design (9)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| UX-01 | 12 | Implement owner's designs faithfully; no independent redesign or new identity | Web app | 3 In progress | none | All screens | none | Owner approves | Finish in step 3: Interim palette proposed at owner's request; owner designs still to come |
| UX-02 | 12 | Responsive and mobile layouts | Web app | 3 In progress | none | All screens | none | Phone and desktop checked | Finish in step 3: Phone width not visually checked |
| UX-03 | 12 | Reusable components, design tokens, clear navigation | Web app | 3 In progress | none | All screens | none | Review | Finish in step 3 |
| UX-04 | 12 | Loading, empty, error, success states and form validation | Web app | 3 In progress | none | All screens | none | Each screen | Finish in step 3: Redesign pending |
| UX-05 | 12 | Accessibility, sensible animation, performance | Web app | 4 Immediate | none | All screens | none | Keyboard and contrast checks | Build in step 3 |
| UX-06 | 12 | No dead buttons or mock data posing as real; label incomplete features | Web app | 4 Immediate | none | All screens | none | Audit | Build in step 3 |
| UX-07 | A | Keepsake design: ivory paper, muted plum, dusty rose, serif, texture, two-page layout | Web app | 3 In progress | none | All screens | none | Owner approves | Finish in step 3: Book screen not built |
| UX-08 | A | Proper redesign across authentication, home, My Diary, Our Diary, People and companion, per UI_DIRECTION | Web app | 3 In progress | none | All screens | none | Owner approves; responsive | Finish in step 3: Our Diary and companion not built |
| UX-09 | A | Avoid template dashboards, excess rounded cards, random gradients, needless decoration, inconsistency and dead buttons | Web app | 4 Immediate | none | All screens | none | Design review | Build in step 3 |

## Testing (15)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| TST-01 | 13 | User A cannot read B's private diary | Tests | 1 Verified | test users | none | Agent tests | Automated test | Keep covered by tests |
| TST-02 | 13 | A cannot read B's private letters | Tests | 5 Later | test users | none | Agent tests | Automated test | Build after the buildathon |
| TST-03 | 13 | Members read authorised shared entries | Tests | 1 Verified | test users | none | Agent tests | Automated test | Keep covered by tests |
| TST-04 | 13 | Non-members cannot access a space | Tests | 1 Verified | test users | none | Agent tests | Automated test | Keep covered by tests |
| TST-05 | 13 | Revoked members lose access | Tests | 1 Verified | test users | none | Agent tests | Automated test | Keep covered by tests |
| TST-06 | 13 | Cards visible only to authorised recipients | Tests | 5 Later | test users | none | Agent tests | Automated test | Build after the buildathon |
| TST-07 | 13 | Private content never reaches another user's agent | Tests | 1 Verified | test users | none | Agent tests | Automated test | Keep covered by tests |
| TST-08 | 13 | Retrieval cannot cross permissions | Tests | 1 Verified | test users | none | Agent tests | Automated test | Keep covered by tests |
| TST-09 | 13 | Deleting a source removes derived embeddings and caches | Tests | 4 Immediate | test users | none | Agent tests | Automated test | Build in step 4 |
| TST-10 | 13 | Unconfirmed dates cannot trigger reminders | Tests | 4 Immediate | test users | none | Agent tests | Automated test | Build in step 7 |
| TST-11 | 13 | AI letters not sent without explicit action | Tests | 5 Later | test users | none | Agent tests | Automated test | Build after the buildathon |
| TST-12 | 13 | Uploads cannot bypass access control | Tests | 4 Immediate | test users | none | Agent tests | Automated test | Build in step 9 |
| TST-13 | 13 | Tests for utilities, components, routes, agent tools and schemas, database, permissions, realtime, auth, retrieval, dates, media | Tests | 4 Immediate | test users | none | Agent tests | Suites run | Build in step 4 |
| TST-14 | 13 | Failure cases: empty, invalid input, network, AI provider, missing env, expired session, duplicate, database, realtime drop | Tests | 4 Immediate | test users | none | Agent tests | Covered | Build in step 4 |
| TST-15 | 13 | Type check, lint, unit, integration, build, browser and permission checks per phase; never report unrun tests | Tests | 4 Immediate | test users | none | Agent tests | Reported with output | Build in step 4 |

## Documentation (2)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| DOC-01 | 14 | PRODUCT_SPEC, SYSTEM_ARCHITECTURE, DATABASE_SCHEMA, AGENT_ARCHITECTURE, SECURITY_MODEL, API_CONTRACTS, TESTING_STRATEGY, IMPLEMENTATION_ROADMAP, DECISION_LOG, PROGRESS_LOG, ENVIRONMENT_SETUP, DEPLOYMENT_GUIDE, HACKATHON_SUBMISSION | Team process | 2 Unverified | none | none | none | All exist | Verify live |
| DOC-02 | 14 | Documents describe actual implementation and are updated with changes | Team process | 3 In progress | none | none | none | Planned versus built is marked | Finish in step 11 |

## Deployment (3)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| DEP-01 | 16 | Deploy frontend to Vercel and backend to Cloud Run if required | Vercel, Cloud Run | 4 Immediate | applied migrations | none | Agent service | Live URL works | Build in step 11 |
| DEP-02 | 16 | Verify env vars, migrations, auth and AI workflows live | Vercel, Cloud Run | 4 Immediate | applied migrations | none | Agent service | Checked on live app | Build in step 11 |
| DEP-03 | A | Close public sign-up on the demo while account deletion is unavailable | Vercel, Cloud Run | 4 Immediate | applied migrations | none | Agent service | Direct API sign-up refused | Build in step 11; depends on DEP-01 |

## Submission (3)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| HAK-01 | 16,17 | README, demo video, submission details by 2026-12-04 23:59 PKT | Team process | 4 Immediate | demo data | Demo | Working agent | Submitted by owner | Build in step 11 |
| HAK-02 | 17 | Primary demo: account, memory, companion help, approval, extraction, storage, embeddings, question, retrieval, source link | Team process | 4 Immediate | demo data | Demo | Working agent | Runs reliably, no fake responses | Build in step 11 |
| HAK-03 | 17 | Secondary demo: two accounts, shared diary, shared card used by agent, private diary inaccessible | Team process | 5 Later | demo data | Demo | Working agent | Runs reliably | Build after the buildathon |

## My Diary to Our Diary (11)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| CPY-01 | A | Original stays private and owned by its author | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T5 | Build after the buildathon |
| CPY-02 | A | Share creates a separate entry in the chosen space, never synchronised | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T1, T2 | Build after the buildathon |
| CPY-03 | A | Editing or deleting either version never changes the other | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T1 to T4 | Build after the buildathon |
| CPY-04 | A | Owner manages both versions independently | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | Separate edit and delete actions work | Build after the buildathon |
| CPY-05 | A | Members access only the copy, under space permissions; never the original through it | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T5, T7, T8, T11 | Build after the buildathon |
| CPY-06 | A | Explicit action and confirmation to share | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T9 | Build after the buildathon |
| CPY-07 | A | Internal provenance (source ID, sharing metadata), not exposed to members, no access-granting relationship | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T6 | Build after the buildathon |
| CPY-08 | A | Only approved content copied; no automatic private attachments or sensitive metadata | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T9, T10 | Build after the buildathon |
| CPY-09 | A | Agents treat the two as separate records with separate permissions | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T12 | Build after the buildathon |
| CPY-10 | A | Tests that edits, deletions and permission changes cannot expose or modify the other version | Database + server | 5 Later | shared_entries, media, provenance | Share dialog | Separate records | CPY-T1 to T12 pass | Build after the buildathon |
| CPY-11 | A | PROJECT_GUIDE.md and related documents record the decision | Database + server | 2 Unverified | shared_entries, media, provenance | Share dialog | Separate records | Documents updated | Verify live |

## Account lifecycle (17)

| ID | Source | Requirement | Agent or system | Status | Database | UI | AI | Acceptance criteria | Next step |
|---|---|---|---|---|---|---|---|---|---|
| ACD-01 | A | Explicit choice to delete or anonymously retain shared contributions, both explained before confirmation | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T1 | Build in step 10 |
| ACD-02 | A | Private diary, companion data and private media deleted | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T2 | Build in step 10 |
| ACD-03 | A | Derived memories, embeddings, indexes and caches follow the choice and source permissions | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T3, T5 | Build in step 10 |
| ACD-04 | A | Retained contributions expose no private account information | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T4 | Build in step 10 |
| ACD-05 | A | Secure, auditable, resumable deletion workflow | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T7 to T10 | Build in step 10 |
| ACD-06 | A | Ownership, sole-member, placeholder, letter and card edge cases | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T5, T6 | Build in step 10 |
| LFT-01 | A | Former member may delete own contributions without regaining access | Server workflow | 4 Immediate | past contributions | My past contributions | Purge derived data | LFT-T1, T2, T8 | Build in step 10 |
| LFT-02 | A | Cannot edit or delete others' contributions; narrow server operation verifying authorship | Server workflow | 4 Immediate | past contributions | My past contributions | Purge derived data | LFT-T3, T4, T6 | Build in step 10 |
| LFT-03 | A | Attachments and derived records handled consistently | Server workflow | 4 Immediate | past contributions | My past contributions | Purge derived data | LFT-T5, T7 | Build in step 10 |
| ACD-07 | A | Removed contributions show "This contribution was removed"; others' comments kept; deleted content never exposed | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | LFT-T6, ACD-T5 | Build in step 10 |
| ACD-08 | A | Understanding Cards deleted with the owner's account | Server workflow | 4 Immediate | deletion_requests, audit_logs | Account settings | Purge derived data | ACD-T2 | Build in step 10 |
| OWN-01 | A | Owner asked to nominate a successor before deletion; otherwise eligible members invited | Server workflow | 4 Immediate | space_ownership_offers | Space settings | none | OWN-T1, T2 | Build in step 10 |
| OWN-02 | A | No ownership transfer without consent | Server workflow | 4 Immediate | space_ownership_offers | Space settings | none | OWN-T3 to T5 | Build in step 10 |
| OWN-03 | A | Safe closure when nobody accepts, preserving export of permitted data | Server workflow | 5 Later | space_ownership_offers | Space settings | none | OWN-T6 to T10 | Export part later; closure rule awaiting confirmation |
| LFT-04 | A | Removed members keep the narrow deletion right | Server workflow | 4 Immediate | past contributions | My past contributions | Purge derived data | LFT-T8 | Build in step 10 |
| OWN-04 | A | Shared-space content is preserved, not deleted automatically, until an export and closure process exists | Server workflow | 4 Immediate | space_ownership_offers | Space settings | none | No automatic deletion path | Build in step 10; depends on SEC-09, OWN-01 |
| OWN-05 | A | Ownership is never transferred silently or left undefined | Server workflow | 1 Verified | space_ownership_offers | Space settings | none | Ownerless space has a defined read-only state | Keep covered by tests; depends on SPC-01 |
