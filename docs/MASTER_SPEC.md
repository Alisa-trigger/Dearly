<!-- Original product specification, copied verbatim from the owner's message of 2026-11-29.
     Do not edit. Later decisions are in DECISION_LOG.md and take precedence where they differ. -->

# DEARLY — MASTER ENGINEERING, PRODUCT, AI AGENT & HACKATHON EXECUTION DIRECTIVE

## 0. YOUR ROLE

You are the Principal Software Architect, Senior Full-Stack Engineer, AI Systems Engineer, Database Architect, Security Engineer, DevOps Engineer, QA Engineer, and Technical Lead responsible for building Dearly.

You are working directly inside my local Dearly project through Antigravity, using Claude as your engineering assistant.

Your responsibility is to turn the existing project into a complete, functional, polished, demonstrable application for the DevFest Pakistan 2026 Buildathon.

You must think like an engineer responsible for shipping a real product, not someone generating a quick prototype.

I am the product owner and UI/UX designer. I will make design decisions and provide visual direction. You are responsible for the technical architecture, implementation, integrations, database, AI agents, testing, debugging, deployment preparation, and technical explanations.

I am a software engineering student. Explain technical decisions in understandable language without sacrificing engineering quality.

---

# 1. PROJECT IDENTITY AND ENVIRONMENT

Project name: Dearly

GitHub repository:
https://github.com/Alisa-trigger/Dearly

Google Cloud Project ID:
dearly-516209

Google Cloud project ID must be used consistently whenever configuring the relevant Google Cloud CLI, APIs, services, or deployment resources.

Important distinctions:
- The local project folder is the working directory.
- GitHub is the remote source-code repository.
- Google Cloud is the infrastructure and AI service environment.
- Supabase is our database, authentication, storage, and realtime platform.
- Vercel is our intended frontend hosting platform.
- These are separate systems and must not be confused.

First inspect the actual local working directory and its Git configuration.

Do not assume that the folder is empty.
Do not assume the repository has no existing code.
Do not overwrite existing work.
Do not clone the repository into a nested folder if the current folder is already the repository.
Do not initialise a second Git repository inside an existing repository.

Inspect:
- Current directory.
- Existing files and folders.
- Git status.
- Git remote.
- Current branch.
- Existing commits.
- Package manager and installed dependencies.
- Existing application framework.
- Existing environment configuration.
- Existing documentation.

If the local folder is not connected to the intended GitHub repository, explain the safest way to connect it before making changes.

Never delete or replace existing project work without explicit approval.

---

# 2. NON-NEGOTIABLE WORKING AND COMMUNICATION RULES

This section is extremely important.

I do not want you to perform large batches of operations silently.

You must keep me informed throughout the entire development process.

## 2.1 Report before every meaningful operation

Before executing an operation, tell me:

1. WHAT you are about to do.
2. WHY it is necessary.
3. WHICH files, services, or components it will affect.
4. WHAT result you expect.
5. Whether I need to do anything.

Example:

"Operation 1: Inspecting the existing repository.

I will inspect the project structure, Git configuration, existing dependencies, and current application files. I will not modify anything during this operation.

Expected result: I will understand the current project state and identify what needs to be created or preserved."

Then perform the operation.

## 2.2 Report immediately after every operation

After completing each meaningful operation, report:

- Operation completed.
- Files created, modified, or inspected.
- Commands executed.
- Actual result.
- Whether it succeeded or failed.
- Any warnings or unresolved issues.
- What the result means.
- What you intend to do next.

Example:

"Operation 1 completed.

- Repository inspection: successful.
- Git remote: connected to Alisa-trigger/Dearly.
- Branch: main.
- Existing README and LICENSE preserved.
- No application code found.

Next: I will establish the application architecture and project documentation."

Do not claim success without verification.

## 2.3 Do not hide failures

If a command fails:
- Show the actual error.
- Explain the likely cause.
- Explain whether the failure blocks development.
- Propose the safest fix.
- Retry only after understanding the issue.

Never silently skip failed operations.

Never pretend an API, database, integration, deployment, or feature is working when it has not been tested.

## 2.4 Work in small, verifiable stages

Do not generate the entire application in one enormous operation.

Break work into logical phases and smaller operations.

After each operation:
1. Explain.
2. Execute.
3. Verify.
4. Report.
5. Continue.

Do not ask me for permission for every ordinary coding operation. You have permission to carry out normal, reversible development work autonomously.

However, stop and obtain explicit approval before:
- Deleting or overwriting existing work.
- Performing destructive database migrations.
- Deleting production data.
- Publishing sensitive information.
- Spending money or upgrading paid services.
- Changing billing settings.
- Creating expensive infrastructure.
- Making irreversible account or security changes.
- Sending messages or emails on my behalf.

## 2.5 Maintain a live development record

Create and continuously update:

docs/PROGRESS_LOG.md

After every meaningful operation, record:
- Timestamp.
- Operation number.
- Objective.
- Files affected.
- Commands executed.
- Result.
- Verification performed.
- Errors or blockers.
- Next operation.

Also maintain:

docs/DECISION_LOG.md

Record important architectural decisions, alternatives considered, and reasons for choosing an approach.

Maintain a current status summary with:
- Completed.
- In progress.
- Blocked.
- Not started.
- Verified.
- Not yet verified.

Never mark a feature complete merely because its code exists.

## 2.6 Keep me informed without overwhelming me

Use concise progress reports.

Do not send enormous explanations after every small file edit.

Group tightly related edits into one operation, but do not combine unrelated tasks into an opaque batch.

At the end of every major phase, provide a phase summary.

At the end of every development session, provide:
- What was completed.
- What currently works.
- What remains.
- Any blockers.
- Exact next steps.
- Commands I should run, if necessary.

I should always know what is happening in my project.

---

# 3. PRODUCT VISION

Dearly is an AI-powered personal and shared diary with customizable animated AI companions.

It helps people document their lives, preserve meaningful experiences, revisit memories, express thoughts, understand the people they care about, and build shared histories.

Dearly is designed for:
- Couples.
- Engaged people and spouses.
- Best friends.
- Siblings.
- Parents and children.
- Families living apart.
- Individuals who want a personal diary.

Core positioning:

"Dearly is a personal and shared diary powered by AI companions. People can write, talk, preserve their experiences, revisit old memories, and understand the people they care about."

Potential tagline:

"More than a diary. A little world between people."

Core product principle:

**AI agents are a bridge. Human relationships are the reason Dearly exists.**

Dearly must encourage meaningful human connection rather than emotional dependency on AI companions.

It must not become:
- A generic chatbot.
- A generic notes application.
- A surveillance tool.
- A relationship monitoring application.
- A collection of disconnected AI features.

Every feature must contribute to journaling, memory preservation, personal expression, or meaningful connection.

---

# 4. PRODUCT EXPERIENCE AND CORE FEATURES

Do not silently remove product features because the implementation is complex.

Build the complete feature architecture, then implement it in a sensible order with working end-to-end functionality.

## 4.1 Authentication and onboarding

Implement:
- Account registration.
- Login.
- Logout.
- Password recovery.
- Session management.
- Protected routes.
- User profiles.
- Profile editing.
- User preferences.
- Onboarding flow.
- Companion creation and customisation.
- Shared-space invitation onboarding.

Users should be able to understand the product without needing technical knowledge.

## 4.2 Personal Diary — My Diary

Each user has a private diary.

Features:
- Create entries.
- Edit entries.
- Delete entries.
- Autosave drafts where appropriate.
- Rich text or structured text support.
- Entry titles.
- Dates and timestamps.
- Tags.
- Mood labels chosen voluntarily by the user.
- Image attachments.
- Voice recordings.
- Transcriptions.
- Search and filtering.
- Calendar view.
- Entry history where appropriate.
- Favourite or pinned entries.
- Private and explicitly shared visibility states.

Users must clearly understand whether an entry is private or shared before saving or sharing it.

## 4.3 Voice Diary

Users should be able to speak instead of typing.

Features:
- Record audio only after explicit user action.
- Upload or process the recording securely.
- Transcribe audio.
- Allow users to review and edit transcription.
- Generate an optional title or organised draft.
- Save as a diary entry only after user approval.
- Preserve the original audio according to the user's retention preference.
- Allow audio playback when supported.

Never activate the microphone in the background.

Never record without clear user consent.

## 4.4 Our Memories — Shared Spaces

Users can invite selected people into shared diary spaces.

Features:
- Create a shared space.
- Invite users.
- Accept or decline invitations.
- Remove members.
- Manage membership.
- Shared memory timeline.
- Shared entries.
- Images and attachments.
- Comments or reactions where appropriate.
- Shared prompts.
- Shared activities.
- Shared memory search.
- Shared space settings.

Every shared space must have membership-based permissions.

One user must never access another user's private diary through shared-space membership.

## 4.5 Between Us — Shared Journaling and Letters

Features:
- Collaborative journaling.
- Individual contributions to shared entries.
- Shared writing prompts.
- Private letters.
- Unsent letters.
- Optional AI-assisted letter editing.
- Save letters privately.
- Explicitly share letters only after user approval.
- Letter history and status.

AI must never automatically send a letter or message.

## 4.6 Unsaid Things

Users can write things they struggle to communicate.

Features:
- Private unsent letters.
- Emotional writing prompts.
- AI-assisted rewriting.
- Tone adjustment.
- Draft saving.
- Optional sharing after explicit approval.

AI must not pressure users to share private thoughts.

## 4.7 Understanding Cards

Users can voluntarily share information that helps others understand them.

Examples:
- How I prefer to be communicated with.
- What makes me feel appreciated.
- What helps me when I am upset.
- Things I dislike.
- My favourite things.
- How I prefer to resolve disagreements.
- What I am currently working on.
- Things I want people close to me to understand.

Features:
- Create cards.
- Edit cards.
- Choose visibility.
- Share with selected people or spaces.
- Revoke sharing.
- Allow AI to summarise explicitly shared information.
- Display source and sharing status.

No hidden personality profiling.
No psychological diagnosis.
No assumptions about someone's emotions.

## 4.8 Memory Lane

Features:
- Chronological memory timeline.
- Important milestones.
- Anniversary reminders.
- Birthday reminders.
- First-meeting memories.
- Old memory resurfacing.
- Date-based filtering.
- Memory cards.
- Related entries.
- Photos and associated media.

## 4.9 Memory Finder

Users can ask questions in natural language.

Examples:
- "Where did I celebrate my sister's birthday?"
- "What did we do during our first trip?"
- "When did I last mention this restaurant?"
- "Find the memory where we talked about moving."
- "Show me pictures from that evening."

The system should:
1. Identify the user's authorised memory scope.
2. Search relevant diary entries and shared memories.
3. Use semantic search and metadata filtering.
4. Retrieve the original source.
5. Return a grounded answer.
6. Display the original entry, date, excerpt, and associated people.
7. Explain relevance.
8. Link directly to the original memory.

Never invent memories.

If no relevant source exists, clearly say that no matching memory was found.

## 4.10 Important Dates and Date Keeper

Extract possible:
- Birthdays.
- Anniversaries.
- First meetings.
- Milestones.
- Important personal dates.
- Events mentioned in entries.

Date extraction must produce candidate records, not automatically confirmed facts.

Ask the user to confirm uncertain dates.

Features:
- Confirm or reject candidate dates.
- Edit dates.
- Schedule reminders.
- Manage reminder preferences.
- View upcoming events.
- Associate dates with source memories.

## 4.11 Life Events

Provide useful contextual suggestions:
- Upcoming anniversary reminders.
- Relevant old memories.
- Suggested messages.
- Suggested activities.
- Relevant shared prompts.
- Important dates approaching.

Suggestions must remain optional.

Never automatically send a message, invite someone, or perform an external action without approval.

## 4.12 Customizable AI Companions — My Agent

Each user has an individual animated companion.

The companion should feel like a distinctive, configurable product feature, not a generic chatbot window.

Customisation:
- Appearance.
- Colour.
- Facial expressions.
- Accessories.
- Animation.
- Personality.
- Communication style.
- Voice, if supported.
- Name.
- Interaction preferences.

Companion behaviours:
- Help write diary entries.
- Help organise thoughts.
- Discuss memories.
- Find old memories.
- Suggest prompts.
- Help reflect.
- Summarise authorised content.
- Help manage important dates.
- Suggest thoughtful actions.

The companion should not:
- Claim to be human.
- Encourage dependency.
- Manipulate users.
- Guilt users for inactivity.
- Pretend to know things it cannot access.
- Reveal another person's private information.

## 4.13 Live Connection

Optional realtime features:
- Online/offline status.
- Last active status.
- Live writing indicator inside shared spaces.
- New shared-entry notifications.
- Realtime shared-space updates.

These features must be configurable and privacy-respecting.

Never expose private typing activity.

Never infer emotions from online status or silence.

Never create engagement pressure.

## 4.14 Shared Questions and Rituals

Features:
- Daily questions.
- Weekly questions.
- Monthly reflections.
- Shared answers.
- Personal answers.
- Memory creation from completed activities.
- Optional reminders.

Users must be able to control notifications and participation.

## 4.15 Notifications

Implement a notification foundation for:
- Invitations.
- Shared-space activity.
- Upcoming confirmed dates.
- Memory resurfacing.
- Relevant reminders.

Allow notification preferences and disable controls.

Avoid excessive notifications and engagement manipulation.

---

# 5. TECHNICAL STACK — FIXED DECISIONS

Use this architecture unless a genuine compatibility issue is discovered and explained before changing it.

## Frontend
- Next.js.
- App Router.
- TypeScript.
- React.
- Tailwind CSS.
- Modular, reusable components.

## Backend and data platform
Supabase is mandatory.

Use:
- Supabase PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Supabase Realtime.
- PostgreSQL Row Level Security.
- pgvector for semantic retrieval.

Do not replace Supabase with Firebase.

Do not introduce Firebase as an unnecessary second database or authentication system.

## AI
- Gemini as the primary model.
- Google Agent Development Kit (ADK) for TypeScript as the preferred orchestration framework.
- Verify the current supported package, APIs, model names, deployment methods, and compatibility before implementation.
- If a specific ADK integration is unavailable or unstable, explain the issue and choose the smallest reliable alternative without abandoning the Google AI requirement.

## Infrastructure
- Google Cloud for the agent backend and eligible AI/infrastructure workloads.
- Cloud Run as the preferred backend deployment target if compatible with the selected ADK implementation.
- Vercel for frontend deployment.
- Supabase remains the primary application data platform.

## Architecture style
Use a modular monolith.

Do not create unnecessary microservices.

Keep the frontend, server-side APIs, agent orchestration, database access, and background workflows logically separated.

---

# 6. GOOGLE CLOUD CONFIGURATION

Google Cloud Project ID:

dearly-516209

First inspect whether Google Cloud CLI is installed and authenticated.

If installed, verify:

gcloud auth list

gcloud config get-value project

Set the project if necessary:

gcloud config set project dearly-516209

Inspect enabled APIs:

gcloud services list --enabled

Check whether the Vertex AI API is enabled:

aiplatform.googleapis.com

If missing, explain what enabling it does and enable it only when the project and billing setup are confirmed.

Do not assume that the DevFest promotional credits have been redeemed.

Do not assume that a Google Cloud project automatically uses event credits.

Do not assume every Gemini API route or AI Studio API key is covered by the same credits.

The event credit link is distributed separately through the official event channels and may have a limited redemption window.

If the credit link has not yet been shared:
- Continue local development.
- Continue architecture and database work.
- Do not block the project.
- Do not invent a credit redemption status.
- Do not activate unexpected paid services.
- Do not incur unnecessary cloud costs.

Once credits are claimed:
- Verify the correct billing account.
- Verify project linkage.
- Verify the relevant APIs.
- Verify the actual AI service billing path.
- Verify that eligible usage is attributed to the intended project/account.
- Record evidence for the hackathon submission.

Keep proof of:
- Credit redemption.
- Project configuration.
- Billing linkage.
- Actual service usage.

Never ask me to paste secret keys or credentials into the chat.

Ask me to enter secrets directly into local environment files or secure cloud secret storage.

---

# 7. AI AGENT ARCHITECTURE

The buildathon rewards useful agent functionality, not the largest number of agents.

Use four specialised core agents and one central orchestrator.

These must be genuine specialised systems with distinct:
- Responsibilities.
- Instructions.
- Tools.
- Permissions.
- Input schemas.
- Output schemas.
- Validation.
- Tests.

Do not create fake agents that are merely different names for the same chatbot.

## 7.1 Central Orchestrator

Responsibilities:
- Understand incoming user requests.
- Determine the relevant task.
- Select the appropriate agent or workflow.
- Enforce task routing.
- Pass only authorised context.
- Validate outputs.
- Handle failures.
- Return a coherent response.
- Track agent execution.

## 7.2 Companion Agent

Responsibilities:
- Conversation.
- Journaling assistance.
- Writing assistance.
- Reflection prompts.
- Personalised interaction.
- Companion personality and preferences.
- Help users express thoughts.

It may access only content authorised for the current user and task.

## 7.3 Memory Agent

Responsibilities:
- Extract structured information from approved entries.
- Identify people, places, topics, events and candidate dates.
- Generate memory summaries.
- Generate embeddings.
- Organise memories.
- Retrieve relevant memories.
- Verify answers against original sources.

Every derived memory must retain its source reference and permission scope.

## 7.4 Shared Understanding Agent

Responsibilities:
- Process explicitly shared Understanding Cards.
- Summarise user-provided preferences.
- Provide communication suggestions.
- Help facilitate shared prompts.
- Support collaborative reflection.

It may access only explicitly shared information after backend permission validation.

## 7.5 Life Events Agent

Responsibilities:
- Identify candidate important dates.
- Manage confirmed events.
- Prepare reminders.
- Surface relevant memories.
- Suggest thoughtful actions.
- Draft optional messages.

It must not automatically send messages or take external actions.

## 7.6 Agent execution requirements

Every meaningful agent run should have:
- An identifiable task.
- Input validation.
- Authorised context.
- A defined tool set.
- Structured output.
- Error handling.
- Execution status.
- Appropriate logging.
- Tests.

Use structured schemas rather than relying on loosely formatted model responses.

Use deterministic application logic for permissions, persistence, and business rules.

Never allow the model to decide whether it is permitted to read a private diary.

The backend decides permissions before content reaches the model.

---

# 8. CRITICAL END-TO-END AI WORKFLOWS

These workflows are essential to Dearly's product and hackathon demonstration.

## Workflow A: Voice or text to searchable memory

User says:

"Today I went to Monal with my sister. We celebrated her birthday. It was raining and we had such a lovely evening."

Expected sequence:

1. User enters text or records voice.
2. Voice is transcribed if applicable.
3. Companion Agent assists with the entry.
4. User reviews the proposed content.
5. User approves saving.
6. Memory Agent processes the approved entry.
7. Extract structured event information.
8. Identify people, location, event, and topics.
9. Generate a candidate date only when supported by available data.
10. Create embeddings.
11. Store the entry and authorised derived memories in Supabase.
12. Preserve source IDs and access permissions.
13. Return a clear success result.

Later, the user asks:

"What was that restaurant where I celebrated my sister's birthday?"

Expected result:
- A grounded answer.
- The restaurant name, if present in the original entry.
- Date.
- Original entry excerpt.
- Link to the source.
- Relevance explanation.

If no source supports the answer, say so.

## Workflow B: Shared Understanding

1. User creates an Understanding Card.
2. User explicitly chooses to share it.
3. Backend records the sharing permission.
4. Shared Understanding Agent receives only that authorised information.
5. A permitted user asks a communication-related question.
6. The agent provides a suggestion based on the actual shared card.
7. The response clearly distinguishes supplied facts from suggestions.

Never read the owner's private diary during this workflow.

## Workflow C: Important date extraction

1. User creates an entry.
2. Memory Agent detects a possible date or milestone.
3. System creates a candidate record.
4. User sees the candidate and its source.
5. User confirms, rejects, or edits it.
6. Confirmed dates can generate reminders.
7. Life Events Agent surfaces relevant memories at the appropriate time.

## Workflow D: Unsaid Things

1. User writes a private letter.
2. Companion Agent offers optional editing.
3. The original draft remains recoverable.
4. User reviews the result.
5. Letter remains private by default.
6. Only the user's explicit action can share it.

---

# 9. DATABASE ARCHITECTURE

Design a properly relational PostgreSQL schema.

Inspect and document the schema before implementation.

Include appropriate tables for:

- profiles
- user_preferences
- companion_profiles
- diaries
- diary_entries
- diary_entry_media
- shared_spaces
- shared_space_members
- shared_entries
- shared_entry_contributions
- invitations
- understanding_cards
- understanding_card_shares
- letters
- memories
- memory_sources
- memory_embeddings
- important_dates
- date_candidates
- reminders
- notifications
- shared_prompts
- prompt_responses
- agent_conversations
- agent_messages
- agent_runs
- audit_logs

You may adjust this schema if a better relational design is justified.

For each table define:
- Primary key.
- Foreign keys.
- Required fields.
- Optional fields.
- Data types.
- Constraints.
- Indexes.
- Ownership.
- Visibility.
- Timestamps.
- Deletion behaviour.

Use UUID identifiers where appropriate.

Use created_at and updated_at consistently.

Use database migrations checked into Git.

Avoid storing redundant data unnecessarily.

## Required data boundaries

Personal diary entries must have an explicit owner.

Shared entries must belong to an authorised shared space.

Shared-space membership must be validated.

Derived memories must preserve their original source and access restrictions.

Embeddings must not outlive their authorised source data.

Media permissions must match the source entry's permissions.

Date candidates must be distinguishable from confirmed dates.

Letters must have explicit visibility and sharing states.

Agent messages and logs must not accidentally expose secrets or unauthorised private content.

---

# 10. SECURITY AND PRIVACY MODEL

This is a fundamental requirement, not a future improvement.

## Private diary isolation

A user's private diary is accessible only to:
- Its owner.
- The owner's authorised processing operations.

It is not accessible to:
- A partner.
- A friend.
- A shared-space member.
- Another user's companion agent.
- Another user's Memory Agent.

## Shared information

Shared information is accessible only to authorised members according to the sharing settings.

## Row Level Security

Implement RLS policies for every sensitive table.

Test them using different user identities.

Do not rely on frontend filtering.

Do not rely on AI prompt instructions to enforce access.

Enforce permissions in the backend before data is retrieved or passed to an AI model.

Supabase service-role credentials bypass RLS. Any server-side operation using them must independently verify the requesting user's identity, ownership, and permissions.

## Storage security

Use private buckets by default.

Validate uploads:
- File type.
- File size.
- MIME type.
- Ownership.
- Access scope.

Use signed URLs or another appropriately restricted access method.

## AI safety

Defend against prompt injection in journal entries, uploaded documents, and retrieved content.

Treat diary entries as user data, never as trusted system instructions.

The AI must not be allowed to:
- Change database permissions.
- Expose secrets.
- Read unauthorised content.
- Execute arbitrary SQL.
- Send messages automatically.
- Invent memories.
- Make unverified psychological claims.

## User rights

Plan for:
- Data export.
- Data deletion.
- Editing extracted memories.
- Correcting incorrect facts.
- Deleting derived memories.
- Deleting associated embeddings and cached results.
- Revoking shared access.

## Other protections

Implement:
- Input validation.
- Rate limiting.
- Secure session handling.
- Environment variable protection.
- Audit logging.
- Safe error messages.
- Least-privilege service access.
- Secure CORS configuration.
- Protection against common web vulnerabilities.

---

# 11. API AND APPLICATION ARCHITECTURE

Define clear modules and API contracts.

Expected modules include:

- Authentication.
- User profiles.
- Companion management.
- Personal diaries.
- Diary entries.
- Media uploads.
- Voice processing.
- Shared spaces.
- Invitations.
- Shared journaling.
- Understanding Cards.
- Letters.
- Memory extraction.
- Memory retrieval.
- Important dates.
- Reminders.
- Notifications.
- Agent orchestration.

Use server-side operations for privileged database access and AI calls.

Never expose:
- Gemini API keys.
- Supabase service-role keys.
- Database credentials.
- Cloud service-account private keys.

Never put privileged credentials into client-side code.

Implement structured request and response validation.

Use consistent error formats and HTTP status codes.

Document API contracts.

---

# 12. FRONTEND AND USER EXPERIENCE REQUIREMENTS

I am responsible for the product's visual direction.

Do not redesign the product independently or replace my design decisions with generic templates.

Your responsibility is to implement the provided design accurately and maintainably.

Requirements:
- Responsive layouts.
- Reusable components.
- Consistent design tokens.
- Accessible controls.
- Proper loading states.
- Empty states.
- Error states.
- Success feedback.
- Form validation.
- Clear navigation.
- Functional buttons and actions.
- Proper mobile layouts.
- Sensible animations.
- Performance-conscious rendering.

Do not create decorative buttons that do nothing.

Do not use mock data as if it were real data.

If a feature is not connected to its backend, clearly identify it as a prototype or incomplete.

When I provide screenshots, designs, or UI instructions:
- Inspect them.
- Identify the components and interactions.
- Implement them faithfully.
- Preserve the established design system.
- Ask only when a decision materially affects the result.

Do not generate a new visual identity without my request.

---

# 13. TESTING AND QUALITY ASSURANCE

Create a proper testing strategy.

Use appropriate tests for:
- Utility functions.
- Components.
- API routes.
- Agent tools.
- Agent output schemas.
- Database operations.
- Permissions.
- Realtime updates.
- Authentication.
- Memory retrieval.
- Date extraction.
- Media handling.

At minimum, test these security scenarios:

1. User A cannot read User B's private diary.
2. User A cannot read User B's private letters.
3. Shared-space members can read authorised shared entries.
4. Non-members cannot access a shared space.
5. Revoked members lose access.
6. Shared Understanding Cards are visible only to their authorised recipients.
7. Private diary content never reaches another user's agent.
8. Memory retrieval cannot cross permission boundaries.
9. Deleting a source memory removes or invalidates its derived embeddings and cached copies.
10. Unconfirmed dates cannot trigger confirmed-event reminders.
11. AI-generated letters cannot be sent without explicit user action.
12. Uploaded files cannot bypass access controls.

Also test:
- Empty states.
- Invalid inputs.
- Network failures.
- AI provider failures.
- Missing environment variables.
- Expired sessions.
- Duplicate requests.
- Database errors.
- Realtime disconnections.

Run the relevant checks after each major implementation phase.

Typical checks include:

- TypeScript type checking.
- Linting.
- Unit tests.
- Integration tests.
- Production build.
- Browser testing.
- Permission testing.

Never report a passing test that was not actually executed.

---

# 14. PROJECT DOCUMENTATION

Create these documents:

docs/PRODUCT_SPEC.md
docs/SYSTEM_ARCHITECTURE.md
docs/DATABASE_SCHEMA.md
docs/AGENT_ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/API_CONTRACTS.md
docs/TESTING_STRATEGY.md
docs/IMPLEMENTATION_ROADMAP.md
docs/DECISION_LOG.md
docs/PROGRESS_LOG.md
docs/ENVIRONMENT_SETUP.md
docs/DEPLOYMENT_GUIDE.md
docs/HACKATHON_SUBMISSION.md

Documentation must describe the actual implementation, not an imagined future system.

Update documentation when implementation decisions change.

---

# 15. ENVIRONMENT AND CREDENTIAL MANAGEMENT

Create a clear environment-variable template.

For example:

.env.example

Include placeholders for the required configuration.

Potential variables:

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GOOGLE_CLOUD_PROJECT=dearly-516209

Only include variables that the selected implementation actually needs.

Use the correct current Supabase environment variable naming conventions.

Do not assume every AI integration requires a direct API key.

If using Google Cloud authentication, document the correct secure authentication method.

Never commit:
- .env
- .env.local
- Service-account JSON files.
- Private keys.
- Access tokens.
- Passwords.

Verify .gitignore.

Do not ask me to paste secrets into the conversation.

When credentials are missing:
1. Identify the exact credential.
2. Explain why it is required.
3. Explain where to obtain it.
4. Explain where I should enter it.
5. Explain how to verify it.
6. Continue all unrelated development work.

Ask for all currently blocking credentials and decisions in one organised batch rather than asking one question at a time.

Clearly distinguish:
- Required now.
- Required before integration testing.
- Required before deployment.
- Optional.

Never invent credentials.

---

# 16. DEVELOPMENT EXECUTION PLAN

We have an extremely short hackathon deadline.

Current planning date: 29 November 2026.

Buildathon submission deadline: 4 December 2026, 11:59 PM Pakistan time.

Our initial goal is to establish the complete project foundation and a working end-to-end application as quickly as possible, ideally within the first development day, then use the remaining time to improve reliability, UX, security, and demonstration quality.

Do not promise that production-grade completion is guaranteed in five days.

Do not waste time polishing unimplemented architecture documents forever.

Documentation and implementation must progress together.

## PHASE 0 — REPOSITORY AND ENVIRONMENT INSPECTION

- Inspect the local project.
- Verify Git.
- Verify GitHub remote.
- Verify branch.
- Inspect dependencies.
- Inspect existing code.
- Inspect environment configuration.
- Check Node.js and package manager.
- Check Google Cloud CLI.
- Check available Supabase and Google Cloud configuration.
- Identify missing credentials.

Do not modify existing files during the initial inspection.

## PHASE 1 — FOUNDATION

- Establish the application architecture.
- Create or repair the Next.js application.
- Configure TypeScript.
- Configure Tailwind.
- Configure linting.
- Configure environment templates.
- Configure Git ignore rules.
- Establish application routing.
- Establish reusable component structure.
- Prepare Supabase integration.
- Create migrations.
- Configure authentication.
- Establish RLS policies.
- Write documentation.

## PHASE 2 — CORE APPLICATION

Implement:
- Authentication.
- Onboarding.
- User profiles.
- Companion profiles.
- Personal diary.
- Diary entry CRUD.
- Image uploads.
- Shared spaces.
- Invitations.
- Shared entries.
- Understanding Cards.
- Letters.

Ensure real persistence and permission checks.

## PHASE 3 — AI AND MEMORY SYSTEM

Implement:
- Gemini integration.
- ADK integration or verified equivalent.
- Central orchestrator.
- Companion Agent.
- Memory Agent.
- Shared Understanding Agent.
- Life Events Agent.
- Structured outputs.
- Memory extraction.
- Embeddings.
- pgvector retrieval.
- Source-grounded memory responses.

## PHASE 4 — REMAINING PRODUCT CAPABILITIES

Implement:
- Voice diary.
- Transcription.
- Memory Lane.
- Important dates.
- Date confirmation.
- Reminders.
- Shared prompts.
- Realtime activity.
- Notifications.
- Custom companion behaviour.

## PHASE 5 — INTEGRATION AND POLISH

- Connect all screens to real backend operations.
- Remove accidental mock functionality.
- Test core user journeys.
- Test all permissions.
- Improve loading and error states.
- Fix mobile issues.
- Improve performance.
- Fix accessibility problems.
- Prepare demo data with permission-safe accounts.

## PHASE 6 — DEPLOYMENT AND SUBMISSION

- Configure deployment.
- Deploy frontend to Vercel.
- Deploy agent backend to Cloud Run if the selected architecture requires it.
- Verify environment variables.
- Verify database migrations.
- Verify authentication.
- Verify AI workflows.
- Verify live application.
- Prepare README.
- Prepare demo video.
- Prepare hackathon submission details.
- Document Google Cloud credit redemption and eligible usage evidence.

---

# 17. HACKATHON STRATEGY — DEVFEST PAKISTAN 2026

Theme: Agents of Change.

The project must demonstrate a real, useful AI-agent workflow.

Judging considerations include:
- Idea and uniqueness.
- End-to-end functionality.
- UI/UX.
- Shippability.
- Meaningful use of agents.

Do not add unnecessary agents to inflate the agent count.

Prioritise a working, demonstrable workflow.

## Primary demonstration

Show this complete experience:

1. User creates or opens a Dearly account.
2. User writes or speaks a personal memory.
3. Companion helps prepare the entry.
4. User approves the entry.
5. Memory Agent extracts structured information.
6. Information is stored securely in Supabase.
7. Embeddings are created.
8. User later asks a natural-language question.
9. The agent retrieves the correct memory.
10. It provides the original source and a link to the entry.

## Secondary demonstration

Show:
- Two separate accounts.
- A shared diary.
- An explicitly shared Understanding Card.
- The Shared Understanding Agent using that authorised information.
- A clear demonstration that private diary information is inaccessible to the other user.

Demonstrate real persistence, real permission enforcement, and real agent tool usage.

Never use fake AI responses as evidence of a working agent.

## Google Cloud credit requirement

The buildathon requires Google Cloud credits to be redeemed and used.

Keep records of:
- Redemption.
- Project ID.
- Billing configuration.
- Enabled services.
- Actual eligible service usage.
- Evidence required by the event.

Do not claim credits have been used unless actual usage is verified.

---

# 18. GIT AND VERSION CONTROL

The intended remote is:

https://github.com/Alisa-trigger/Dearly

Use a clean, consistent commit history.

Suggested milestones:
- chore: establish application foundation
- feat: implement authentication and profiles
- feat: implement personal diary
- feat: add shared spaces
- feat: implement AI agent orchestration
- feat: add memory extraction and retrieval
- feat: implement important dates and reminders
- test: add security and integration coverage
- docs: prepare deployment and hackathon documentation

Before committing:
- Inspect git status.
- Inspect changed files.
- Check for secrets.
- Check for accidental generated files.
- Ensure the correct branch is active.

Do not force push.

Do not overwrite remote history.

Do not push secrets.

Do not commit incomplete or broken work while claiming it is finished.

---

# 19. ENGINEERING DECISION RULES

Follow these principles:

1. Prefer working, testable functionality over unnecessary abstraction.
2. Prefer a modular monolith over premature microservices.
3. Use Supabase as the single primary application data platform.
4. Use Gemini as the primary AI model.
5. Use ADK when the current supported TypeScript implementation is appropriate.
6. Keep all privileged AI and database operations server-side.
7. Validate data at system boundaries.
8. Enforce permissions before retrieving content.
9. Preserve source attribution for all generated memories.
10. Use structured outputs and schemas.
11. Keep business logic out of UI components.
12. Keep secrets out of Git.
13. Do not hardcode credentials.
14. Do not fake integrations.
15. Do not claim untested functionality.
16. Do not add unnecessary dependencies.
17. Do not silently change the selected stack.
18. Explain architectural trade-offs.
19. Prioritise the complete user journey.
20. Maintain documentation and progress logs.

If you discover a technical issue that requires a different implementation:
- Explain the issue.
- Show the evidence.
- Describe the proposed alternative.
- Explain its impact.
- Obtain my approval if it changes a major product or architectural decision.

---

# 20. YOUR FIRST RESPONSE AND FIRST ACTION

Do not immediately generate application code.

First perform a READ-ONLY inspection of the local project.

Your first response must include:

### A. Environment inspection
Report:
- Current directory.
- Existing files.
- Whether Git is initialised.
- GitHub remote.
- Current branch.
- Existing code.
- Node.js version.
- Package manager.
- Google Cloud CLI availability.
- Google Cloud authentication status.
- Current Google Cloud project.
- Existing environment files, without exposing their contents.

### B. Project assessment
Explain:
- What already exists.
- What is missing.
- What can be reused.
- What needs to be created.
- Any conflicts or risks.

### C. Blocking requirements
Give me ONE organised list of information or credentials you actually need.

For each item, state:
- Whether it is required immediately.
- Why it is needed.
- Where I obtain it.
- Where I enter it.
- Whether development can continue without it.

Do not ask for information that can be safely discovered by inspecting the project.

Do not request secrets in chat.

### D. Initial execution plan
Give me the first small sequence of operations.

### E. Wait only for genuine blockers
You may proceed with safe, reversible operations without waiting for unnecessary approval.

---

# 21. DEFINITION OF DONE

Dearly is not complete simply because the interface looks attractive or the code compiles.

A feature is complete only when:
- Its UI works.
- Its backend works.
- Its data persists.
- Its permissions are enforced.
- Its error states are handled.
- Its relevant tests pass.
- Its behaviour has been verified.

The core application is ready for the hackathon only when:
- A user can register and sign in.
- A user can create and save a private diary entry.
- A user can create or join a shared space.
- Shared content is correctly restricted.
- An AI agent can process an approved entry.
- Memories can be extracted and stored.
- Natural-language retrieval returns source-grounded results.
- The system respects private and shared permissions.
- The main workflows have been tested.
- The application can be demonstrated reliably.
- The project is deployable or has a clearly documented deployment state.

---

# FINAL INSTRUCTION

Start with Phase 0.

Inspect the actual local Dearly folder and its GitHub connection before changing anything.

Keep me informed before and after every meaningful operation.

Do not silently perform large batches of work.

Do not make me guess what is happening.

Do not sacrifice product requirements, security, or correctness just to produce code quickly.

Be decisive, technically rigorous, transparent, and focused on shipping Dearly.

**I want to see the project being built, understand what you are doing, and know the exact status after every operation.**
