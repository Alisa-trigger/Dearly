# Account deletion, former members and letters

Approved by the product owner on 2026-11-29 (decisions 10 to 12). **Design only; nothing is built or tested.** Items marked *(proposed)* fill gaps in the approved decisions and await confirmation.

## 1. Account deletion

### Choice shown before confirmation

| | A. Delete my shared contributions | B. Keep them without my identity |
|---|---|---|
| Shared entries, contributions, comments, reactions, shared answers, shared files | Removed | Stay, shown as "Former member" |
| Memories, embeddings, date candidates and dates derived from them | Removed | Stay with the content; account links removed |
| Private diary, drafts, versions, letters and originals, companion, preferences, cards, private answers, agent history, private files, avatar | Removed | Removed |

The screen also says: names, faces, voices or personal details **inside** retained text, photos or recordings are not removed; copies others already saved cannot be recalled; the action cannot be undone; export is offered first. There is no default selection.

### Workflow

1. Re-authenticate and confirm identity with the auth server.
2. Record a `deletion_requests` row with the choice.
3. Block further sign-in and writes.
4. Apply the choice: derived data, shared content, then private data.
5. Delete storage objects.
6. Delete the auth user last.
7. Mark complete; keep a minimal audit record with no email or content.

Each step is safe to repeat, so a failed run resumes. A request is not reported complete until files are gone.

### Edge cases

| Case | Behaviour |
|---|---|
| A: others commented or contributed under my entry | My title, body and files are erased and a "removed" placeholder stays; their contributions remain |
| I own a space with other members | Ownership passes to the longest-standing active member *(proposed)* |
| I am the only active member | The space and its contents are deleted, whichever choice *(proposed)* |
| Spaces I already left | The choice covers them too |
| Understanding Cards I shared | Deleted in both choices, as personal data *(proposed)* |
| Letters I sent | Recipient copies follow the same choice; if kept, sender shows as "Former member" *(proposed)* |
| Letters I received | My copies are deleted; senders' originals are untouched |
| Invitations sent by me or to my email | Deleted |
| Other users' AI chats citing deleted memories | Redacted |
| Memory with several sources | Deleted, then rebuilt from remaining sources |
| Signed file links already issued | Work until they expire (kept short); files are deleted |
| Database backups and data already processed by AI | Retention must be checked and disclosed |

### Acceptance criteria and tests

| ID | Criterion and test |
|---|---|
| ACD-T1 | Cannot proceed without an explicit choice, confirmation and re-authentication |
| ACD-T2 | Both choices remove every private record and private file |
| ACD-T3 | A removes the user's shared content, files, memories, embeddings and dates |
| ACD-T4 | B keeps content with no author ID, name, avatar or email in any response or stored link |
| ACD-T5 | Other members' content survives both choices |
| ACD-T6 | Ownership transfer and sole-member cases behave as stated |
| ACD-T7 | A run interrupted at each step resumes and completes |
| ACD-T8 | One user cannot start or alter another's deletion |
| ACD-T9 | The old session and credentials no longer work |
| ACD-T10 | An audit record exists and holds no private content |

## 2. Deletion after leaving a space

Applies to members who left **or were removed** *(removed members proposed)*.

- A "My past contributions" screen lists only the caller's own items: own text or file, its date, and the space name as it was when they left. No others' content, member list or current space details.
- One server operation, delete only. No reading of the space, no editing.
- It verifies `author_id` is the caller. Anything else returns `not_found`.
- Deleting removes the item's files, memories, embeddings, date records and cached answers.
- If others contributed under the item, their contributions stay under a "removed" placeholder. Others' comments are never deleted by this.

| ID | Criterion and test |
|---|---|
| LFT-T1 | Former member can list and delete only their own items |
| LFT-T2 | Still cannot read the space, its entries, files or members |
| LFT-T3 | Cannot delete another member's item, even by ID; no sign it exists |
| LFT-T4 | Cannot edit anything, including their own items |
| LFT-T5 | Files and derived records go with the item |
| LFT-T6 | Others' contributions under it survive |
| LFT-T7 | Repeating the request is harmless; the action is audited |
| LFT-T8 | Removed members behave the same; strangers get nothing |

## 3. Letters

- The original (`letters`, with versions and files) is readable only by the sender.
- Sending creates an independent `sent_letters` copy with its own files, after a preview and explicit confirmation.
- No foreign key or policy connects the copy to the original. Source details are in a sender-only provenance record.
- Editing or deleting the original never changes the copy.
- The recipient never sees drafts, versions, AI suggestions, unselected files or the original ID.
- Only text and files the sender selects are copied; file metadata is stripped.
- No agent can send.

| Case | Behaviour |
|---|---|
| Who can receive | Someone sharing an active space with the sender *(proposed)* |
| Relationship ends after sending | Recipient keeps the copy *(proposed)* |
| Can the sender edit or recall a sent copy | No; read-only for the sender *(proposed)* |
| Recipient deletes their copy | Original unaffected; the sent copy disappears for both |
| Sending again | Makes a new copy; a repeated click does not send twice |
| Send fails part way | No visible letter; copied files removed |
| AI processing of received letters | None unless the recipient asks *(proposed)* |

| ID | Criterion and test |
|---|---|
| LTR-T1 | Nothing is sent without confirmation |
| LTR-T2 | Editing or deleting the original leaves the copy and its files unchanged |
| LTR-T3 | Recipient cannot read the original, versions, drafts or files, even by ID |
| LTR-T4 | Recipient deleting the copy leaves the original unchanged |
| LTR-T5 | Third parties cannot read either |
| LTR-T6 | Files are separate objects without location metadata |
| LTR-T7 | Ineligible recipients are refused; duplicate requests send once |
| LTR-T8 | No agent tool can send |
