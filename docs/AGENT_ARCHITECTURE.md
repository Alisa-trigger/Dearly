# Agent architecture: two logical agents

**State: direction approved (decision 27). No agent code exists and no model call has been made.**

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

AI reads an entry or page only after the author's "Add to memories". Editing removes it from retrieval until the author updates permission; revoking deletes memories and embeddings. Private and shared memories are separate rows.

**Date discovery:** a manual "Find dates" action (a one-time permission for that entry) and automatic suggestions for entries already added to memories. Nothing is saved or scheduled without approval. Whether automatic suggestions may also read entries not added to memories is open; until decided, they may not.

## Models (from documentation, unconfirmed)

| Item | Documented | To confirm |
|---|---|---|
| Generation | `gemini-3.8-flash`, `us` multi-region (not listed for `us-central1`) | A test call; billing |
| Embeddings | `gemini-embedding-001`, `us-central1` | Test call; 768 dimensions |
| Framework | `@google/adk` | TypeScript multi-agent; structured output with tools |
| Voice input | `audio/webm` | Browser formats, especially iPhone |
| Node | 24.13.0+ | Met: 24.22.3 |

If ADK proves unsuitable, the fallback is `@google/genai` with the same boundaries, raised first.
