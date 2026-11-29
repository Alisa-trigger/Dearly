# Agent architecture

**Implementation state: planned. No agent code exists yet.**

## Flow

1. The server verifies the user.
2. Deterministic code resolves what that user may access for this task.
3. The orchestrator routes the request to one agent.
4. The agent works only through its allowed tools, which run as that user.
5. Output is validated; the run is recorded in `agent_runs`.

| Agent | Responsibility | Tools (planned) | Reads | Output |
|---|---|---|---|---|
| Orchestrator | Route, pass context, validate, handle failure | route | Request metadata | Agent choice and final response |
| Companion | Conversation, writing help, reflection, letter editing | get current draft, find own memories, get companion profile | Current user's authorised content | Reply or suggested draft |
| Memory | Extract, summarise, embed, retrieve, verify | read approved entry, save memory, save candidate date, search memories | Approved source; authorised memories | Structured extraction; answer with source IDs |
| Shared Understanding | Summarise shared cards, suggest communication | get cards shared with me | Explicitly shared cards only. No diary tool exists for it | Facts (with card IDs) separated from suggestions |
| Life Events | Candidate and confirmed dates, resurfacing, ideas, draft messages | list dates, find related memories | Authorised dates and memories | Suggestions and drafts. No send tool |

Each agent has its own instructions, input and output schemas, permissions and tests.

A private entry and its shared copy are **separate records with separate permissions** (decision 9). Memories are derived from each independently. Shared-space tasks never receive the original or its provenance, and no agent can share an entry.

## Findings from Google documentation (2026-11-29, not tested)

- `gemini-3.8-flash` is **not listed for `us-central1`**. Proposed: location `us` for generation, `us-central1` for embeddings; see SHARED_BOOK_AND_MEMORY.md section 7.
- Embeddings: `gemini-embedding-001` is text only, 3072 dimensions by default, configurable. `gemini-embedding-2` also takes images and audio.
- Live two-way voice needs `gemini-3.8-live`; speech output uses a text-to-speech model.
- SDK: `@google/genai` with `enterprise: true`, project and location; server only.

## Runs and failures

Every run has an ID, task, validated input, status, duration and error code. On model or schema failure the app says so and keeps the user's text; it never substitutes an invented answer. Saving an entry does not depend on AI succeeding.

## Retrieval

Embed the question, call `match_memories()` as the user with filters, answer only from the returned sources, check cited IDs, and show excerpt, date, people, relevance and link. With no adequate match, say none was found.

## Technology, to verify before building

| Item | Documented today | Still to confirm |
|---|---|---|
| `@google/adk` 2.5.0 | `LlmAgent`, `FunctionTool` | TypeScript multi-agent API; Cloud Run deploy command |
| Structured output | `outputSchema`; docs say an agent using it has no tools | So tool use and final structuring may be separate steps |
| Node | Quickstart asks 24.13.0+ and npm 11.8+ | Met: 24.22.3 and 11.19.1 |
| Model | `gemini-3.8-flash` | A real call through Vertex AI; region |
| Embeddings | `gemini-embedding-001` | Output dimension (768 assumed) |
| Transcription | Gemini audio input | Supported formats from browser recording |

If ADK proves unsuitable, the fallback is `@google/genai` with the same agent boundaries, schemas and tool allow-lists, raised with the product owner first.
