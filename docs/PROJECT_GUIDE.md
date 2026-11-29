# Project guide

A plain-language starting point. Details live in the linked documents.

## What Dearly is

A personal and shared diary with AI companions. See [PRODUCT_SPEC.md](PRODUCT_SPEC.md).

The centre of the product is the **shared open book** and permission-aware memory: [SHARED_BOOK_AND_MEMORY.md](SHARED_BOOK_AND_MEMORY.md).

## Where things stand

Foundation stage. Email sign-up, login, logout and profile access rules are tested against the development project; the private diary works and its permissions are tested. See [PROGRESS_LOG.md](PROGRESS_LOG.md) and [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md).

## Rules that must not be broken

1. A private diary is readable only by its owner.
2. **Sharing makes an independent copy.** Editing or deleting one version never changes the other, and members never get access to the original.
3. Nothing is shared or sent without the user's explicit action. A sent letter is an independent copy.
   - Deleting an account asks whether to delete shared contributions or keep them anonymously. Private data is always deleted.
   - Space ownership never transfers without consent; letters cannot be edited or recalled.
   - Former members can delete their own past contributions, and nothing else. See [DELETION_AND_LETTERS.md](DELETION_AND_LETTERS.md).
4. Permissions are enforced by the server and database, never by an AI prompt.
5. AI answers about memories must come from real sources. Your companion may read your own saved diary; shared pages need their author's "Add to memories".
6. Secrets stay out of Git and out of the browser.

## Sign-in in this version

Email and password through Supabase Auth. For development and the demo, email addresses are **not verified**; password reset and Google sign-in are off. See [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md).

Current plan: [MVP_PLAN.md](MVP_PLAN.md) and [SCOPE.md](SCOPE.md).

Design and invitations: [UI_DIRECTION.md](UI_DIRECTION.md), [USERNAME_INVITATIONS.md](USERNAME_INVITATIONS.md).

## Run it

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm check    # type check, lint, unit tests, build (before committing)
pnpm test:rls # permission tests against the Supabase project
pnpm test:auth # real sign-up, login, logout (after pnpm build)
```

Setup of keys and services: [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md).

## Autopush (approved; stops when its terminal or session ends)

Start with `npm run autopush`.

`powershell -ExecutionPolicy Bypass -File .utopush.ps1` commits `main` about a second after you save, and pushes. Code is committed only after type check, lint and unit tests pass, so it takes longer. Use `-QuietSeconds 180` for fewer commits.

- Skips while you have staged files or while `.git/dearly-busy` exists.
- Blocks secret-looking files and files over 5 MB; respects `.gitignore`.
- Runs type check, lint and unit tests, except for documentation-only changes.
- Refuses to start over unpushed commits; `.git/autopush.hold` stops pushing.
- Stop with `Ctrl+C` or by creating `.git/autopush.stop`. Log: `.git/autopush.log`.
- Tests: `powershell -ExecutionPolicy Bypass -File scripts	est-autopush.ps1` (temporary repositories only).

## Backups

Run `pnpm backup` before every migration: [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md).

## Map

| Question | Document |
|---|---|
| How is it built? | [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) |
| What is stored? | [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) |
| Who can see what? | [SECURITY_MODEL.md](SECURITY_MODEL.md) |
| What do the agents do? | [AGENT_ARCHITECTURE.md](AGENT_ARCHITECTURE.md) |
| What are the endpoints? | [API_CONTRACTS.md](API_CONTRACTS.md) |
| How is it tested? | [TESTING_STRATEGY.md](TESTING_STRATEGY.md) |
| What comes next? | [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) |
| Why was it decided? | [DECISION_LOG.md](DECISION_LOG.md) |
| Deploy and submit | [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md), [HACKATHON_SUBMISSION.md](HACKATHON_SUBMISSION.md) |
