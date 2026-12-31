# Database schema

Postgres through Prisma. This file is agreed first; the Prisma schema follows it.

✅ decided · 🟡 proposed, needs Ansh's yes · ❓ open question

## Conventions 🟡

- IDs are random UUIDs, safe to show in a URL ✅. Dates are UTC.
- Every private table can be traced to one owner, and its queries filter on that owner.
- Deleting a note sets `deletedAt`. Nothing a person wrote is removed at once.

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

## `notes` 🟡

| Field | Notes |
|---|---|
| `id`, `ownerId` | index on `ownerId, updatedAt` |
| `title` | 1 to 200 characters |
| `slug` | unique, set on first publish |
| `publishedVersionId` | empty means private |
| `deletedAt` | empty means live |
| `createdAt`, `updatedAt` | |

## `drafts` 🟡

One per note: the working copy.

| Field | Notes |
|---|---|
| `noteId` | primary key |
| `revision` | goes up by one on every save |
| `blocks` | ordered list as JSON |
| `updatedAt` | |

## `note_versions` 🟡 (HUB-04)

| Field | Notes |
|---|---|
| `id`, `noteId`, `number` | unique on `noteId, number` |
| `label` | optional, such as "before exam" |
| `createdAt` | |

## `blocks` and `note_version_blocks` 🟡 (HUB-04)

| Table | Fields | Notes |
|---|---|---|
| `blocks` | `id`, `noteId`, `type`, `content`, `source`, `contentHash` | never updated; unique on `noteId, contentHash` |
| `note_version_blocks` | `versionId`, `position`, `blockId` | the order of blocks in one version |

A new version reuses every block whose content did not change.

## Block types 🟡

| Type | Content |
|---|---|
| `heading` | level 1 to 3, text |
| `text` | Markdown |
| `code` | language, code |
| `latex` | expression |
| `mermaid` | diagram source |
| `image` | file reference, description |
| `board` | board reference (HUB-06) |

`source` is empty for a person's own writing. AI blocks will record the video and timestamp, or "added by AI".

## Open questions ❓

1. Where do image files live? Needs a storage choice before image blocks are built.
2. Limits: 500 blocks a note and 100 KB a block?
3. How long do deleted notes stay before they are removed for good?
