# Dearly: UI and route audit

Audited 3 December 2026. Subject: the **deployed** site, commit `1bf2bdf`, https://dearly-staging-murex.vercel.app.
Nothing in the application was changed for this audit.

**Not covered:** "Try Dearly AI" (`/try-ai` and its menu item). It is in Git (`a10fd33`) but **not deployed**; it needs migration `20261208000000_demo_limits.sql` first.

Screenshots: [`docs/ui-audit/screenshots/desktop`](ui-audit/screenshots/desktop) (1280 px) and [`mobile`](ui-audit/screenshots/mobile) (390 px), 60 screens each. They use two temporary accounts with invented content, both deleted afterwards. In the screenshots, events show the kind "Other" because of how the capture script filled the form, not because of the app.

## How to read "tested"

| Mark | Meaning |
|---|---|
| **S** | Screenshotted today on the live site at both widths |
| **U** | An action was performed today through the live screens |
| **J** | Covered by the earlier live browser runs on `2e441a3` (journey 134/0, release check 44/0, two-browser book 28/0). `1bf2bdf` differs only by one note on sign-up |
| **L** | Covered only by older tests against a local build |
| **N** | Not browser-tested |

"Mobile: fits" means no sideways scrolling at 390 px was measured. It is emulation in desktop Edge, **not** a real phone, Safari or a screen reader.

---

## A. Route inventory

### Signed out

| # | Route | Page | Reached from | Mobile | Tested |
|---|---|---|---|---|---|
| 1 | `/` | Landing | Logo, goodbye page | fits | S J |
| 2 | `/login` | Sign in | Landing, redirects | fits | S U J |
| 3 | `/register` | Create account | Landing, sign in | fits | S U J |
| 4 | `/forgot-password` | Password reset request | **Nothing**. Returns 404: switched off | fits | S L |
| 5 | `/auth/error` | "That link did not work" | Failed email or OAuth links only | fits | S N |
| 6 | `/goodbye` | Account deleted | Account deletion | fits | S U J |
| 7 | any unknown address | Framework default 404 | Mistyped links | fits, unreadable (see D) | S |

### Signed in

| # | Route | Page | Reached from | Tested |
|---|---|---|---|---|
| 8 | `/welcome/username` | Choose a username | Forced redirect when an account has none | J (no screenshot) |
| 9 | `/dashboard` | Home | Menu | S J |
| 10 | `/diary` | My Diary list | Menu, home book | S J |
| 11 | `/diary/new` | New entry | Diary list, empty Memory Lane | S U J |
| 12 | `/diary/[id]` | One entry | Diary list, Lane, Look back, AI sources | S J |
| 13 | `/diary/[id]/edit` | Edit entry | Entry | S L |
| 14 | `/our-diary` | Shelf of shared books | Menu | S J |
| 15 | `/our-diary/[spaceId]` | Open shared book | Shelf, space page, AI sources | J (see note) |
| 16 | `/people` | Invitations and spaces | Menu, home | S U J |
| 17 | `/spaces/[id]` | One space: members, deletion | Home book, People | S J |
| 18 | `/memory-lane` | Timeline by year | Menu only | S J |
| 19 | `/understanding` (`?tab=shared`, `?edit=`) | Understanding Cards | Menu, AI card citations | S U J |
| 20 | `/letters` (`?tab=inbox\|sent\|drafts`) | Letter lists | Menu, home notice | S J |
| 21 | `/letters/new` | Write a letter | Letters | S U J |
| 22 | `/letters/[id]` | My draft or sent letter | Letters | S J |
| 23 | `/letters/received/[id]` | Sealed letter | Letters | S J |
| 24 | `/events` (`?view=month`, `?past=1`) | Events and calendar | Menu, home, entry | S U J (past view: S) |
| 25 | `/reminders` (`?edit=`, `?from=`) | Reminders | Menu, home, entry, events | S U J |
| 26 | `/companion` | AI chat and consent | Menu, several "turn it on" links | S J |
| 27 | `/companion/creator` | Creature maker | `/companion`, creature's menu | S U J |
| 28 | `/account` | Account | Header button | S J |
| 29 | `/account/delete` | Delete account | Account | S U J |
| 30 | `/account/update-password` | Change password | Account | S J |

**Note on route 15:** today it stayed on "Opening the book…" from the audit computer. That screen connects the browser directly to Supabase, and this computer's network was resetting those connections (the live server itself reached Supabase normally). The earlier two-browser test passed. So the book was **not visually verified today**, and there are no book screenshots with content.

### Addresses with no screen

| Route | Purpose |
|---|---|
| `/api/media/diary` | Photo upload |
| `/api/cron/media-cleanup` | Daily deletion of removed photo files (a scheduled run has not been confirmed) |
| `/auth/confirm`, `/auth/callback` | Email-link and OAuth returns (both features are off) |

**Pages not reachable through normal navigation:** `/forgot-password` (disabled), `/auth/error`, `/welcome/username`. `/letters/new` and `/companion/creator` are one level down only.

---

## Page by page

"AI" below means Google Gemini through the app's two agents. The live site uses the free tier, which **answers only for listed test usernames**; every other account gets a "test mode" refusal.

### 1. Landing `/`
- **Does:** introduces Dearly with three feature blurbs.
- **Interactions / actions:** Create an account, I have an account, Sign in.
- **Data:** none, fixed text. **Backend / AI:** none.
- **Placeholder content:** the three "Available" labels are fixed text.
- **Missing:** no mention of Letters, Memory Lane, Cards, companion or events; shows the signed-out version even when signed in (so the logo appears to log you out).

### 2 and 3. Sign in `/login`, Register `/register`
- **Does:** email and password sign-in; sign-up with username, name, email, password.
- **Data:** Supabase Auth. **AI:** none.
- **Hidden by switches:** "Continue with Google" and "Forgot password?" exist in code but are off.
- **Missing:** password recovery, email verification, show-password.

### 8. Choose username
- One field. Needed so others can invite you. Shows a "not set up" card if the database lacks usernames.

### 9. Home `/dashboard`
- **Sections:** date and greeting; Your books (My Diary and one book per space); letter-waiting notice; Upcoming events (30 days); Look back (older diary entries, chosen by date, **no AI**); Coming up (reminders, 14 days); notification opt-in; Invitations with Accept and Decline.
- **Data:** profile, spaces, invitations, events, letters, reminders, diary.
- **Inconsistent:** a space book opens `/spaces/[id]` (members), while the same book on `/our-diary` opens the writing book.
- **Missing:** no "write today" button, no companion or Memory Lane entry point, no recent shared activity.
- **States:** has loading and error screens. Mobile: fits; reminders and invitations drop to the bottom.

### 10. My Diary `/diary`
- **Does:** entries grouped by month; latest entry preview (desktop only). Write an entry.
- **Data:** own diary entries (private by database rule). **AI:** none here.
- **States:** empty, loading, error, "Entry deleted".
- **Missing:** search, filtering by tag or mood, calendar view, photo thumbnails, a book or page feel.

### 11 and 13. New and edit entry
- **Interactions:** title, date, mood list, text, tags; Save privately; Cancel. With companion on: Improve wording, Ask me questions (AI writing help; sends unsaved text; changes nothing until accepted).
- **Missing:** photos can only be added **after** saving; no voice, video, attachments, autosave or draft protection.

### 12. Entry `/diary/[id]`
- **Interactions:** read; add, caption and remove photos (up to 10); Edit; Add an event; Add a reminder; Delete (dropdown with warning); with companion on, Find dates (AI), then Save event per suggestion.
- **Data:** entry, private photo storage, linked reminder count. **Not read by AI:** photos.
- **Missing:** previous/next entry, link back to the list, showing events or milestones linked to this entry, sharing to a space. Captions cannot be edited in the interface.

### 14. Our Diary shelf `/our-diary`
- **Does:** one book cover per space. Empty state links to People.
- **Duplicate:** the same books appear on Home.
- **Inconsistent:** covers use an older soft style (rounded, soft shadow).

### 15. Open book `/our-diary/[spaceId]` (from code and earlier tests)
- **Interactions:** earlier/later spread; New spread; Pause live / Resume; two pages side by side (tabs on phones); live typing and "Here now"; Add to / Remove from memories; Page history; writing help on your own page; Ask about our memories (Shared Memory Agent) with source links and suggested events/reminders to save.
- **Data:** shared book tables, browser talks to Supabase directly for live updates.
- **Missing:** shared photos (database only, no screen), voice, spread titles, contents list. **If the connection fails, it shows "Opening the book…" forever** with no error or retry.

### 16. People `/people`
- **Interactions:** search an exact username; invite to a space with history choice; sent list with Withdraw; received list with Accept/Decline; your spaces; Create space.
- **States:** loading, error, rate-limit, not-found.
- **Confusing:** this is also the only place to **create a space**, which its name does not suggest.

### 17. Space `/spaces/[id]`
- **Interactions:** Open the book; member list; creator: Remove member, Ask to delete (7 days), Cancel, Delete for good; member: Leave; ownerless: Take over.
- **Missing:** rename, space events/memories/cards in one place, last active, rituals. Not in the menu; "People" is highlighted.

### 18. Memory Lane `/memory-lane`
- **Does:** own entries plus visible events and milestones on a timeline, with year buttons.
- **Data:** diary and events. **AI:** none.
- **Problems:** the text says "in the order they happened" but lists newest first; **future** events appear in it.
- **Missing:** photos, shared pages, letters, "on this day", opening an event, filters.

### 19. Understanding Cards `/understanding`
- **Interactions:** My cards / Shared with me; create with five kinds; Edit; Share with a person or space; Stop sharing; Delete; Suggest a question (AI, sends only the card kind).
- **AI use:** both agents may cite cards that were shared appropriately.
- **Missing:** shared prompts or rituals, responses to someone's card, view by person.

### 20 to 23. Letters
- **Interactions:** Received / Sent / Drafts tabs; write, check recipient, preview, confirm and send; save draft; envelope that opens; delete own copy. AI drafting help when companion is on.
- **Data:** letters tables. **AI:** writing help only.
- **Visual bug:** on an opened letter the envelope flap **covers the page heading**.
- **Missing:** attachments, scheduled delivery, replies.

### 24. Events `/events`
- **Interactions:** Coming up / Calendar / Past; filter by kind and owner; month arrows; add (kind including milestone, date, time, repeat, place, who for, notes, reminder); Add a reminder; Edit; Keep independently; Delete.
- **Mobile:** fits, but calendar titles are cut to a few letters, calendar days cannot be tapped, and the form is far below the list.
- **Missing:** attach memories to a milestone from this screen; open a single event.

### 25. Reminders `/reminders`
- **Interactions:** Overdue / Upcoming / Done / History; add or edit; Done; Reopen or Undo; Keep independently; Delete; browser notification opt-in.
- **Limit:** notifications work only while Dearly is open. No push or email.
- **Inconsistent:** older thin dividers; sources link to a general page rather than the specific event.

### 26. Companion `/companion` (the AI)
- **Interactions:** privacy notice and consent; chat with three starter ideas; source links; save suggested event/reminder; turn off; link to creature maker.
- **Agent:** Personal AI Agent (own diary, events, reminders, cards).
- **Missing:** chat history (cleared on leaving), the creature is not present in the conversation.
- **Note:** the starter "When did we last go somewhere new?" is phrased for a shared life.

### 27. Creature maker `/companion/creator`
- **Interactions:** 5 creatures, body, colours, parts, accessories (some unlock with entries), personality, name; expression preview; Hear it say hello; Save; Start over.
- **Data:** companion profile. **AI:** none. The creature's speech is **fixed scripted lines**, not generated.

### 28 to 30. Account
- Email shown; Change password; Delete account with preview of what is removed.
- **Missing:** edit name or username, export data, notification and companion settings.

---

## Global navigation and shared parts

**Header (every signed-in page):** logo (goes to the signed-out landing page); ten equal buttons: Home, My Diary, Our Diary, Memory Lane, Understanding, Letters, Events, Reminders, People, Companion; Account; Sign out. On desktop it wraps to two rows with "Companion" alone. **On mobile it is 212 px tall, a quarter of the screen**, and there is no menu button.

**Hierarchy today:** flat. Only `/spaces/[id]` sits under another item (People). Back links exist on some detail pages (letters, account, creator) and are missing on others (entry, book, space).

**Popups:** there are **no modals or dialogs**. There are inline dropdowns for: delete entry, delete event, add reminder to event, delete reminder, delete letter, delete received letter, delete/share card, remove member, leave and delete space, remove companion, companion privacy. One popover: the creature's menu (Change look, Quiet mode).

**Companion creature:** fixed bottom-right on all signed-in pages except the maker, only after one is saved. Reacts on writing, saving, Home, Memory Lane and shared pages. On mobile **it and its speech bubble cover text and buttons**. It does not open the AI chat.

**Loading, error, not-found**

| Area | Loading | Error | Not found |
|---|---|---|---|
| Home, Diary, Our Diary, People, Spaces | yes | yes | Diary and Spaces |
| Memory Lane, Understanding, Letters, Events, Reminders, Companion, Account | **none** | **none** | framework default |

There is no app-wide error or 404 page. Empty states exist on every list page, with differing styles (card on some, one grey line on others).

---

## B. Where every feature lives

| Pillar / feature | Where | State |
|---|---|---|
| **1 Personal Diary**: write, mood, tags | `/diary/new`, `/diary/[id]` | Working |
| Photos | `/diary/[id]` | Working |
| Voice, video, other attachments | nowhere | Not built |
| **2 Shared Diaries**: two-page live book | `/our-diary/[spaceId]` | Working (not re-verified today) |
| Spaces, invitations, members | `/people`, `/spaces/[id]`, Home | Working |
| Presence and typing | open book only | Partial; no last active |
| Shared photos | nowhere | Database only |
| **3 Companions**: creature | `/companion/creator`, corner dock | Working, scripted |
| Personal AI Agent | `/companion` | Working for test accounts only |
| Writing help | new/edit entry, book, letters | Same restriction |
| Find dates | `/diary/[id]` | Same restriction |
| **4 Memory Intelligence**: keyword retrieval with sources | `/companion`, book | Working, same restriction |
| Semantic search, any search box | nowhere | Not built |
| Memory consent | open book | Working |
| **5 Shared Understanding**: cards | `/understanding` | Working |
| Shared Memory Agent | bottom of open book | Same restriction |
| **6 Life Events**: events, milestones, calendar | `/events`, Home, `/memory-lane` | Working |
| Event-to-memory links | "Add an event" on an entry; source links on `/events` | Partial |
| Resurfacing | Home "Look back" | Basic, date-based |
| **7 Unsaid Things**: letters, drafts, unsent | `/letters` | Working |
| Attachments, scheduled delivery | nowhere | Not built |
| **8 Memory Lane** | `/memory-lane` | Basic |
| **9 Live Connection** | open book; reminder notifications | Partial; no app notifications |
| **10 Shared Prompts and Rituals** | nowhere (AI card-question ideas are not this) | Not built |
| Reminders | `/reminders`, Home, entries, events | Working while open |
| Account, deletion | `/account` | Working |
| Password recovery | switched off | Not usable |

---

## D. Problems, in priority order

### Blocks understanding or a demo
1. AI refuses ordinary accounts, and the screens look available until you try.
2. Ten flat menu items; on mobile the header fills a quarter of the screen.
3. The shared book can hang forever with no message when the connection is blocked.
4. "Companion" means two different things: the AI that reads your diary, and a creature that "cannot read anything".
5. The same space leads to different places from Home and from Our Diary.
6. Logo sends signed-in people to the signed-out landing page.

### Visible defects
7. Opened letter: envelope flap covers the heading.
8. Unknown address: near-black framework 404 with unreadable text (captured in headless Edge; it follows the device's dark setting).
9. Creature covers content and controls on mobile.
10. Memory Lane order contradicts its description and includes future events.
11. Mobile calendar unreadable and not tappable.

### Inconsistency
12. Two styles: landing, sign-in, shelf and book are soft; the app is hard-edged.
13. Labels (tags) look like buttons; actions are variously buttons, underlined text and dropdown text.
14. Page widths and back links differ from page to page.
15. Create forms sit beside lists on desktop and far below them on mobile.
16. "Events", "Reminders", "Coming up" and "Upcoming events" overlap in meaning.

### Missing experience
17. No search anywhere.
18. No onboarding after sign-up; a new user sees mostly empty sections.
19. No diary or book feel in My Diary (it is a list); no page turns.
20. Related things are not connected: no entry↔milestone, space↔its events and cards, or person view.
21. No settings (profile, notifications, companion).
22. Missing pillars: voice, video, rituals, scheduled letters, letter attachments, semantic search, shared photos.

### Duplicates
- Books: Home and Our Diary. Invitations: Home and People. Upcoming: Home, Events, Reminders, Memory Lane. Turn-companion-on prompts on five screens.

---

## E. Proposed information architecture (a proposal; nothing built)

Five places instead of ten. **Every current route stays**; they are regrouped.

| Place | Contains | Existing routes |
|---|---|---|
| **Today** | Write now, what's waiting, coming up, a resurfaced memory, creature | `/dashboard` |
| **My Diary** | Pages · Letters (drafts, unsent) · Memory Lane | `/diary/*`, `/letters/*`, `/memory-lane` |
| **Us** | Shared books · each space (members, memories, ask) · Understanding · rituals later · invitations | `/our-diary/*`, `/spaces/[id]`, `/people`, `/understanding` |
| **Plans** | Calendar · events and milestones · reminders | `/events`, `/reminders` |
| **Companion** | Talk (AI) · Look and personality · What it can see | `/companion`, `/companion/creator` |
| Corner menu | Account, password, deletion, sign out | `/account/*` |

- **Phone:** a bottom bar with those five. **Desktop:** the same five across the top, with a second row inside each place.
- **Letters** appear under My Diary (writing) and are announced on Today; received letters could also show under Us.
- **One space page:** the book first, with members, memories and settings as tabs, so every book link goes to the same place.
- **Names:** use "Companion" for the creature and its voice, and say plainly when something is the AI and what it reads.
- **Order of redesign:** navigation and shell → Today → diary and book → space page → Memory Lane → plans → the rest.

### Decisions for you
1. Do the five places and their names feel right?
2. Letters under My Diary or under Us?
3. Should the creature be the face of the AI chat, or stay separate from it?
