# Dearly: proposed page hierarchy and navigation map

**Five places approved on 3 December 2026. The redesign is not built.** Every current address keeps working.

## The five places

| Place | What it is for |
|---|---|
| **Today** | What matters now |
| **My Diary** | What is only yours |
| **Us** | You and the people you are close to |
| **Plans** | What is coming |
| **Companion** | Your creature and the help it fronts |

Phone: a bar of five at the bottom. Desktop: the same five across the top. Account and sign out sit in a corner menu.

## Hierarchy

```
Today                    /dashboard
  an open two-page book (your reference picture), with a list of dates down the left

My Diary
  Pages                  /diary              closed book, opens to a ring binder (read)
    Write                /diary/new          lined page, photos, stickers
    Read one             /diary/[id]         binder spread, read-only
    Rewrite              /diary/[id]/edit    same page as Write
  Memory Lane            /memory-lane        curved carousel of pages
  Letters                /letters            drafts, unsent, sent, received
    Write a letter       /letters/new
    A draft              /letters/[id]

Us
  Our home               /our-diary          spaces, invitations, letters, cards
  A space                /spaces/[id]        tabs: Book · Memories · Cards · People · Rituals (later) · Settings
    Shared book          /our-diary/[spaceId]
  People                 /people             find, invite, create a space
  Understanding          /understanding      mine · shared with me
  Letters between us     the same letters, shown where one was intentionally sent or shared
    A letter for you     /letters/received/[id]
    A sent letter        /letters/[id]

Plans
  Calendar               /events?view=month  default view; days can be tapped
  Coming up and past     /events, /events?past=1
  Reminders              /reminders

Companion
  Talk                   /companion          creature beside the chat
  Look and personality   /companion/creator
  What it can see        a section on /companion

Corner menu              /account, /account/update-password, /account/delete, sign out
Demo (once deployed)     /try-ai             a button on Today and in Companion

Signed out               /, /login, /register, /forgot-password (off), /goodbye, /auth/error
```

## Today, matching your reference

| Part of the picture | In Dearly | Needs a database change? |
|---|---|---|
| Date list on the left | days you have written; choosing one opens that day | no |
| Sun and date | the day's date | no |
| Framed picture and caption | that day's diary photo, or a Dearly illustration | no |
| Week strip and streak | days written this week and in a row | no |
| Prompt card with time | a daily prompt from a built-in list (not AI) | no |
| Heart on the card | keep a favourite prompt | yes |
| Lined writing area | writes today's diary page | no |
| "Where are you right now" | a place saved with the page, typed by you | yes |

Letters, invitations, reminders and coming events, now on the home page, move to a small "waiting for you" tray beside the book so nothing is lost. On a phone the two pages stack and the dates run across the top.

The layout follows your picture; its name, logo and artwork belong to another product and are not copied.

## How places connect

- A diary page links to: Memory Lane on its date, its events and reminders, and "write a letter about this".
- A milestone in Plans or Memory Lane opens the pages connected to it.
- A space is reached the same way from Today and from Us: always the space page, with the book first.
- A person's name opens what you share with them: spaces, their shared cards, letters between you.
- A letter notice on Today opens the letter; closing it returns to Us.
- The logo goes to Today when signed in.

## Who answers, and what it can read

| Where you ask | Agent shown | Can read | Cannot read |
|---|---|---|---|
| Companion, diary pages | Personal AI Agent | your diary, your events and reminders, cards you may see | anyone else's diary, photos |
| Inside a space | Shared Memory Agent | pages added to memories and cards shared with that space | every private diary |
| Corner creature | none: scripted lines | only which kind of page you are on and how many events are near | all writing |

The creature appears beside either agent, with a label naming the agent and what it reads.

## Order of work

1. Shell and navigation (fixes: logo, tall mobile header, creature covering content, 404)
2. Today
3. My Diary: write page and stickers, then the binder
4. Us and the space page (fixes: two destinations for one book, book loading forever, envelope flap)
5. Memory Lane carousel (fixes: order and future events)
6. Plans (fixes: mobile calendar)
7. Companion

## Decided

- Letters live under My Diary by default. Sharing is always explicit; a sent or shared letter also appears in that shared context. One letter system.
- The creature is the persistent visual companion and a way in to the AI. It reads nothing and is not an agent.
- Today brings together memories, relationships, unsaid things, shared experiences, what is coming and the companion, not only writing.

## Every pillar has a home

| Pillar | Home | Built today |
|---|---|---|
| Personal diary, photos | My Diary | yes |
| Voice, video, attachments | My Diary | **no** |
| Shared book | Us | yes |
| Shared photos | Us | **database only** |
| Companion creature | Companion, corner | yes |
| Memory retrieval with sources | Companion, spaces | keyword only |
| Semantic retrieval | Companion, spaces | **no** (needs billing approval) |
| Shared understanding | Us | yes |
| Life events, milestones | Plans, My Diary | partly (linking incomplete) |
| Unsent and sent letters | My Diary | yes |
| Scheduled letters, letter attachments | My Diary | **no** |
| Memory Lane | My Diary | basic |
| Live connection, presence | Us | partly (open book only) |
| Shared prompts and rituals | Us, Today | **no** |
