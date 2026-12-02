# Agent architecture: two logical agents

**State: direction approved (decision 27). No agent code exists. Both models answered a test call.**

## Shape

```
Request -> server verifies the user and fixes the scope -> router (ordinary code)
             |                                             |
      Personal AI Agent                            Shared Memory Agent
      the user's own data                          one space, with history rules
             \___________ tools run as the user (RLS) ____________/
                                   |
                     Gemini on Vertex AI (ADK), server only
```

Two agents, one service, one codebase. They differ by instructions, tools and reachable data.

| | Personal AI Agent | Shared Memory Agent |
|---|---|---|
| Scope | The signed-in user's private data | Exactly one space the user belongs to |
| Handles | Memory recall, diary and writing help, tag suggestions, reflection, letters, reminders and recurrence, dates and events, voice, companion look and personality, history, rediscovery | Shared recall and media, shared dates, milestones, events and reminders, help with shared writing, rediscovery, summaries of explicitly shared Understanding Cards |
| Never | Reads another person's diary | Reads any private diary, including members' own |

The private companion answers from private records. Asking about a space switches to the Shared Memory Agent for that space, so the two permission domains are never mixed in one tool call.

## Mapping of the earlier four agents and orchestrator

| Earlier requirement | Now |
|---|---|
| AGT-01 Orchestrator | Server routing code: authorised context, validation, failures, run tracking |
| AGT-03 Companion | Personal (conversation, writing, reflection, personality); shared writing help in Shared |
| AGT-04 Memory (extract, embed, retrieve, verify) | A common memory service used by both, with separate scopes |
| AGT-05 Shared Understanding | Shared Memory Agent, shared cards only |
| AGT-06 Life Events | Both: personal dates and reminders in Personal, space ones in Shared; drafts only |
| AGT-07, AGT-08 | Apply to both: run records, schemas, tests; code decides access |
| AGT-02 "four distinct agents" | Wording preserved in the inventory; delivered as two agents by decision 27 |

## Tools (planned)

| Tool | Personal | Shared |
|---|---|---|
| `search_memories`, `open_source` | Own | This space |
| `list_dates`, `propose_date`, `propose_reminder` | Own | This space |
| `suggest_tags`, `suggest_rewrite` | Yes | Writing help only |
| `get_shared_cards` | No | Yes |

No tool takes a user or space ID from the model. No tool saves a reminder or date without confirmation, or shares, sends, deletes or changes permissions. "Propose" tools create a suggestion the person accepts or rejects.

## Asking and adding

Retrieval: search as the user, reload the sources, answer only from them, verify cited IDs, show date, excerpt and link, or say nothing was found. At most four tool calls per question.

**Access:** the Personal agent uses the owner's saved diary entries (not drafts) without an extra step. The Shared Memory Agent uses a shared contribution only after its author's "Add to memories"; editing suspends it, revoking deletes derived data. Private and shared memories are separate rows.

**Date discovery:** automatic suggestions from the owner's saved entries (and consented shared content), plus a manual "Find dates" action. Nothing inferred is saved, and no reminder created, without confirmation.

## Models

| Item | State |
|---|---|
| `gemini-3.8-flash`, location `us` | **Test call succeeded** (2026-11-29) |
| `gemini-embedding-001`, `us-central1`, 768 dimensions | **Test call succeeded** |
| `@google/adk` | Not tried: multi-agent and structured output with tools |
| Audio input | `audio/webm` documented; not tried |

Credits and billing coverage are unverified: [GOOGLE_CLOUD_CHECKLIST.md](GOOGLE_CLOUD_CHECKLIST.md). If ADK proves unsuitable, the fallback is `@google/genai` with the same boundaries, raised first.

## Reminder tools (2026-12-01)

Both agents have `list_reminders` and `propose_reminder`. Neither can save.

| When | The saved reminder | What the Shared Agent reads |
|---|---|---|
| Its page is in memories | Visible to members | The reminder |
| "Add to memories" withdrawn, or the page edited since consent | Kept, still visible | Not the reminder, not the page |
| Consent given again | Unchanged | The reminder again |
| The page is removed | Deleted | Nothing |

A suggestion made after the Shared Agent has been shown pages must name its source page.
A private diary entry works the same way: deleting it deletes the reminders linked to it. A reminder survives only if the owner detaches it first ("Keep it independently"), which also lets it outlive a shared page.

## Planner tools (2026-12-02)

Both agents share `src/features/companion/core/planner-tools.ts` (tool definitions and proposal checks) and `planner-store.ts` (what they may read). Tools: `list_reminders`, `list_events`, `propose_reminder`, `propose_event`. Proposals carry every source id the tools returned; ids a tool did not return are dropped.

The Shared Agent reads a saved reminder or event only while every source page of it is in memories. Withdrawing any one hides it from the agent (members still see it); giving permission again restores it. Removing any source page deletes the item.

A person's own Personal Agent reads their own reminders and events and no one else's. An unclear date is never proposed: the agent must ask.

## Understanding Cards (2026-12-03)

Tool `list_understanding_cards` is given only to agents built with a card reader (`planner.cards`). Personal Agent: the owner's cards, plus cards shared with them unless in free-tier test mode. Shared Agent: `list_space_cards` for its space only. Every read goes through the asker's own client, so sharing rules and revocation apply on each call. A reply can cite a card only if the tool returned it; a claim that cites an unknown card is refused. The instructions forbid diagnosis and guessing feelings, and a real-model test checks it.
