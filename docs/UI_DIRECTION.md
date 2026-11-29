# UI redesign direction

**Status: proposed 2026-11-29, awaiting approval. The app still shows the interim design.** Mock-up: [design/redesign-mockup.html](design/redesign-mockup.html).

## Problems in the current interface

| Problem | Where |
|---|---|
| Looks like a generic template: gradient banner and three identical cards | Home page, dashboard |
| Pill buttons and large rounded corners everywhere | All screens |
| No paper, book or memory character | All screens |
| No navigation to the main areas | Signed-in screens |
| Heading font is a system fallback | All screens |
| Large unused space on desktop | Sign-in, diary |
| Diary list is a stack of generic boxes | My Diary |
| Deleting uses a plain expanding control | Entry page |

Reviewed from screenshots of the home and sign-in pages and from the code of signed-in screens.

## Design system

| Element | Choice |
|---|---|
| Background | Ivory `#f8f2e8` with faint paper grain; paper `#fffaf1` |
| Text | Ink `#3a2a35`, soft `#7a6873` |
| Accents | Plum `#633b58`, dusty rose `#a9637a`, blush `#efd9da`, rules `#e4d5c6` |
| Type | Cormorant Garamond for headings and diary pages; Nunito Sans for interface text |
| Shape | 3 to 4 px corners; thin rules; soft paper shadows; no gradients as decoration |
| Spacing | Steps of 4 px; one content width of 1040 px |

## Screen structure

| Area | Content |
|---|---|
| Navigation | Home, My Diary, Our Diary, People, Companion; the current one underlined. Phone: the same five, wrapping or in a bottom bar |
| Sign in and register | A closed book cover beside the form; register includes the username |
| Home | Today's date, your books on a shelf, pending invitations |
| My Diary | Month index on the left, open page on the right; one column on a phone |
| Our Diary | Two facing pages with a centre fold; save, pause and presence states; spread navigation. Phone: one page with a switch |
| People | Username search, sent and received invitations |
| Companion | The character beside the conversation; answers link to the source |

## Rules

- Areas that are not built are left out of navigation or clearly marked; no control pretends to work.
- Text contrast and keyboard focus are checked for every screen.
- Redesign keeps form behaviour, so existing sign-in and diary tests must still pass.

## Order of rebuild

Design tokens and navigation; sign-in and register; home; My Diary; then Our Diary and People as they are built; companion last.
