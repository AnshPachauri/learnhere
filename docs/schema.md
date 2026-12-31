# Database schema

Postgres through Prisma. This file is agreed first; the Prisma schema follows it.

✅ decided · 🟡 proposed, needs Ansh's yes · ❓ open question

## Conventions 🟡

- IDs are random UUIDs, safe to show in a URL ✅. Dates are UTC.
- Every private table can be traced to one owner, and its queries filter on that owner.
- Deleting a page sets `deletedAt`. Nothing a person wrote is removed automatically ✅.
- A page is a row in `notes`. The name stays, because "page" already means a screen in Next.js.

## `users` ✅

| Field | Notes |
|---|---|
| `id` | |
| `email` | unique; the database refuses capitals, spaces and an empty value |
| `googleId` | unique; no value until the first login, never an empty text; Google's ID for the account, never replaced by a login |
| `name` | the database refuses an empty or blank name |
| `role` | `ADMIN` or `USER`, default `USER`; the database refuses anything else |
| `createdAt` | |

## `sessions` ✅

One per login. Rules: `docs/hld/01-auth.md`.

| Field | Notes |
|---|---|
| `tokenHash` | primary key; SHA-256 of the token. The token itself is never stored |
| `userId` | index; deleting the user deletes their sessions |
| `createdAt` | |
| `expiresAt` | 30 days after `createdAt` |

## `notes` 🟡 (HUB-02)

A page can hold other pages ✅. There are no folders.

| Field | Notes |
|---|---|
| `id`, `ownerId` | index on `ownerId, updatedAt` |
| `parentId` | empty means top level. The database links `parentId, ownerId` to the parent's `id, ownerId`, so a child always has its parent's owner |
| `position` | the order among pages with the same parent |
| `title` | 1 to 200 characters |
| `slug` | unique, set on first publish |
| `publishedVersionId` | empty means private |
| `deletedAt` | empty means live |
| `deletionId` | the same for all pages deleted together, so undo restores exactly those |
| `createdAt`, `updatedAt` | |

## `drafts` 🟡 (HUB-02B)

One per page: the working copy.

| Field | Notes |
|---|---|
| `noteId` | primary key |
| `revision` | goes up by one on every save |
| `blocks` | JSON, at most 200 KB and 2,000 blocks ✅. Its shape follows the editor library ❓ |
| `updatedAt` | |

## `note_versions` 🟡 (HUB-04)

| Field | Notes |
|---|---|
| `id`, `noteId`, `number` | unique on `noteId, number` |
| `title` | the page's title at that moment, so renaming never changes a published page |
| `label` | optional, such as "before exam" |
| `createdAt` | |

## `blocks` and `note_version_blocks` 🟡 (HUB-04)

| Table | Fields | Notes |
|---|---|---|
| `blocks` | `id`, `noteId`, `type`, `content`, `source`, `contentHash` | never updated; unique on `noteId, contentHash` |
| `note_version_blocks` | `versionId`, `position`, `blockId` | the order of blocks in one version |

A new version reuses every block whose content did not change. A block that holds others, such as a toggle, is stored whole.

## Block types ✅

The list is decided; the stored shape of each one is 🟡 until the editor library is chosen (HUB-02B).

| Type | Content | Ticket |
|---|---|---|
| text, heading, to-do, lists, toggle, callout | text; a toggle holds other blocks | HUB-03 |
| link to a page | page ID. The title is looked up, never copied | HUB-03 |
| code, formula, diagram, table | language and code; expression; Mermaid source; cells | HUB-03B |
| image | image ID, caption, alt text | HUB-03C |
| whiteboard | board ID | HUB-06 |

`source` is empty for a person's own writing. AI blocks record the video, round and timestamp, or "added by AI". Editing the block keeps it.

## Later tables 🟡

What each must hold. The fields are written with the HLD of the ticket.

| Table | Holds | Rule | Ticket |
|---|---|---|---|
| `images` | owner, page, real type, size, place in the storage | private unless the published version uses it | HUB-03C |
| `boards` | owner, page, revision, drawing | always belongs to a page; saved like a draft, with a revision | HUB-06 |
| `usage` | per user: pages, boards, bytes of text, bytes of images | checked and changed in one statement, in the same transaction as the change itself. The ticket first counts what already exists | HUB-08 |
| `imports` | owner, path and hash of each imported file, the page it became | unique, so importing twice makes no copies | HUB-09 |
| `ai_calls` | task, cost reserved, real cost | the monthly limit is checked here | HUB-10 |
| `chats`, `chat_messages` | page, messages, suggestions and what they were based on | | HUB-16 |
| `videos` | owner, YouTube video ID, title, transcript, the page it started from | the ID only, never the typed address | HUB-11 |
| `video_rounds` | video, number, draft blocks, the page it was saved to | one round makes at most one page | HUB-12 |

## Open questions ❓

They are listed under the ticket that needs them, in `docs/TICKETS.md`.
