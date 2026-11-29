# Account deletion, former members and letters

Approved by the product owner on 2026-11-29 (decisions 10 to 19). **Design only; nothing is built or tested.** Items marked *(proposed)* are details still awaiting confirmation.

## 1. Account deletion

### Choice shown before confirmation

| | A. Delete my shared contributions | B. Keep them without my identity |
|---|---|---|
| Shared entries, contributions, comments, reactions, shared answers, shared files | Removed | Stay, shown as "Former member" |
| Memories, embeddings, date candidates and dates derived from them | Removed | Stay with the content; account links removed |
| Private diary, drafts, versions, letter originals, companion, preferences, Understanding Cards, private answers, agent history, private files, avatar | Removed | Removed |
| Letter copies others have received, with their files | **Kept**, without account identity | **Kept**, without account identity |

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
| Any deletion of a contribution that has others' comments or additions | Shows "This contribution was removed". Deleted text, files and derived data are erased and never exposed; others' comments remain |
| I own a space with other members | Never transferred without consent. See section 4 |
| I am the only active member | No one can accept, so the closure process in section 4 applies |
| Spaces I already left | The choice covers them too |
| Understanding Cards I shared | Deleted in both choices |
| Letters I sent | My original is deleted. The recipient's independent copy stays in both choices; sender shows as "Former member" |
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
| ACD-T3 | A removes the user's shared-space content, files, memories, embeddings and dates (received letter copies excepted) |
| ACD-T4 | B keeps content with no author ID, name, avatar or email in any response or stored link |
| ACD-T5 | Other members' content survives both choices |
| ACD-T6 | Owned spaces follow section 4 (OWN tests) |
| ACD-T7 | A run interrupted at each step resumes and completes |
| ACD-T8 | One user cannot start or alter another's deletion |
| ACD-T9 | The old session and credentials no longer work |
| ACD-T10 | An audit record exists and holds no private content |

## 2. Deletion after leaving a space

Applies to members who left **or were removed**.

- A "My past contributions" screen lists only the caller's own items: own text or file, its date, and the space name as it was when they left. No others' content, member list or current space details.
- One server operation, delete only. No reading of the space, no editing.
- It verifies `author_id` is the caller. Anything else returns `not_found`.
- Deleting removes the item's files, memories, embeddings, date records and cached answers.
- If others contributed under the item, their contributions stay under "This contribution was removed". Others' comments are never deleted by this.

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
| Who can receive | Only someone who shares at least one space with the sender at the time of sending |
| Sender leaves, or they no longer share a space | Recipient keeps the copy |
| Can the sender edit or recall a sent copy | No |
| Sender deletes their account, either choice | Original, versions, drafts, original files and provenance deleted. Recipient copy and files kept without sender identity |
| Recipient deletes their account | Their received copy and its files are deleted; sender's original unaffected |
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
| LTR-T9 | Sender deletes account choosing deletion: original gone, recipient copy and files still readable by recipient only |
| LTR-T10 | Same with retention: copy kept |
| LTR-T11 | After either, no response or stored link exposes the sender's ID, name, avatar or email |
| LTR-T12 | Recipient account deletion removes their copy and files, not the sender's original |
| LTR-T13 | No operation lets the sender edit or recall a sent copy |
| LTR-T14 | Copy survives sender leaving the space; sending afterwards is refused |
| LTR-T15 | Account deletion while a send is in progress leaves either a complete copy or none |

## 4. Space ownership and closure (decision 14)

Ownership never moves without the new owner's consent.

1. Before deletion, an owner is asked to nominate a successor. The nominee must accept.
2. With no nomination, or a declined or expired one, active members are invited to accept. The first acceptance wins.
3. If nobody accepts, or nobody is eligible, the space closes.

**Closure**

- The space becomes read-only: no new content, edits or invitations. Members may still delete their own contributions.
- Members are notified with the closing date and can export what they are permitted to read.
- A member may still accept ownership before the date, which reopens the space *(proposed)*.
- After the date, the space, its content, files and derived data are deleted. Private diaries and received letters are unaffected.

**Pending the product owner's final approval, not confirmed policy:** an offer (acceptance) period of 7 days, then a read-only closure period of 14 days.

*(Proposed)* The departing owner's private data is deleted and sign-in blocked immediately; they do not wait for an answer. Their contributions follow their deletion choice at once, so exports never include removed content. "Permitted to read" means what that member can see at export time; former members can export only their own contributions.

| ID | Criterion and test |
|---|---|
| OWN-T1 | Nomination changes nothing until the nominee accepts |
| OWN-T2 | Declined, expired or cancelled offers leave ownership unchanged |
| OWN-T3 | Only the invited, active member can accept; nobody can accept for another |
| OWN-T4 | Simultaneous acceptances produce exactly one owner |
| OWN-T5 | A nominee who leaves or starts deleting their account cannot accept |
| OWN-T6 | No acceptance starts closure; the space is read-only and members are notified |
| OWN-T7 | Members export only permitted data; non-members get nothing |
| OWN-T8 | Acceptance during closure reopens the space |
| OWN-T9 | After the date, content, files and derived data are gone; private data elsewhere is intact |
| OWN-T10 | Owner's account deletion completes whether or not anyone accepts |

### Closure while data export is not available (decision 27; proposed rule awaiting confirmation)

Export (SEC-09) is later. Until it exists, **a closing space is never deleted automatically.** It stays read-only: members keep reading what they could already read and may delete their own contributions; no new writing or invitations. The departing owner's private data is still deleted at once and their contributions follow their choice. The 14-day deletion starts only after export is released. This temporarily changes decision 14's timetable and needs the owner's confirmation. Until account deletion itself exists, public sign-up stays closed on any public demo.
