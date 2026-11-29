# Product specification

**Implementation state: sign-up and login work; the private diary works; the shared book, memory and companion are not built.** Detailed requirements and status are in [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md).

Dearly is a **personal and shared memory platform** with customisable animated AI companions. People write or talk, preserve experiences, revisit memories, understand the people they care about and build shared histories.

Three central experiences:

1. **My Diary:** private journaling with text, photos, video and voice.
2. **Our Diary:** a real-time shared open book with two facing pages, where both people write at once and watch each other write.
3. **Our Memories:** long-term, permission-aware recall with evidence.

Design: [SHARED_BOOK_AND_MEMORY.md](SHARED_BOOK_AND_MEMORY.md). It is not a conventional journal with AI added.

Understanding Cards have two parts: cards people write about themselves, and AI-generated questions and prompts.

> More than a diary. A little world between people.

**Core principle:** AI agents are a bridge. Human relationships are the reason Dearly exists.

**For:** couples, engaged people and spouses, best friends, siblings, parents and children, families living apart, and individuals.

**Not:** a generic chatbot or notes app, a surveillance or relationship monitoring tool, or a set of disconnected AI features.

| Area | What a person can do | IDs |
|---|---|---|
| Account | Register, verify, sign in, reset, onboard, set preferences | AUTH |
| My Diary | Keep private entries with media, search and calendar | DRY |
| Voice Diary | Speak, review the transcript, approve, save | VOX |
| Our Memories | Invite people into shared spaces | SPC |
| Between Us | Write together; keep or share letters | BTW |
| Unsaid Things | Draft hard things privately, with optional help | UNS |
| Understanding Cards | Choose what to share about yourself | UND |
| Memory Lane and Finder | Revisit and ask about memories, with sources | LAN, FND |
| Date Keeper and Life Events | Confirm dates, get reminders and suggestions | DAT, LIF |
| My Agent | Personalise an animated companion | CMP |
| Live Connection | Optional, privacy-respecting presence | LIV |
| Rituals and notifications | Shared questions and controlled alerts | RIT, NTF |

Visual design is owned by the product owner. Screens built before designs arrive are deliberately plain.
