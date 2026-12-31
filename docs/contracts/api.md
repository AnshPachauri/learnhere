# API contract

✅ decided · 🟡 proposed, needs Ansh's yes · ❓ open question

## Conventions 🟡

- JSON only. Unknown fields are refused, at any depth. A client can never send `role` or `ownerId`.
- Errors ✅: `{ "error": { "code": "NOTE_NOT_FOUND", "message": "...", "details": {}, "requestId": "..." } }`
- Every answer built by our API routes has an `X-Request-Id` header. The server makes the ID and ignores one sent by the browser. Redirects made by Next.js do not have it.
- Lists: `?cursor=&limit=` (1 to 50, default 20) → `{ items, nextCursor }`
- Every request that changes something must come from our own site (origin check).

| Any route | Code |
|---|---|
| 400 | `VALIDATION_ERROR`, listing every bad field at once |
| 401 | `LOGIN_REQUIRED` |
| 403 | `ADMIN_ONLY`, `BAD_ORIGIN` |
| 404 | `ROUTE_NOT_FOUND`, for any method |
| 405 | `METHOD_NOT_ALLOWED`, with the allowed methods in the `Allow` header |
| 500 | `INTERNAL_ERROR`, always a generic message |

## Health

`GET /api/health` 🌐

| Database | Answer |
|---|---|
| Up | 200 `{ "status": "ok", "db": "up" }` |
| Down | 503 `{ "status": "error", "db": "down" }`, within 3 seconds |

Never cached. Says nothing about why the database is down.

## Notes 🔒 (HUB-02) 🟡

| Endpoint | Success | Errors |
|---|---|---|
| `GET /api/notes` | 200 list: id, title, updatedAt, isPublished | |
| `POST /api/notes` `{ title }` | 201 note with an empty draft | |
| `GET /api/notes/:id` | 200 note and draft | 404 `NOTE_NOT_FOUND` |
| `PUT /api/notes/:id/draft` `{ revision, title, blocks }` | 200 `{ revision }` | 404 · 409 `DRAFT_CONFLICT` with the saved draft |
| `DELETE /api/notes/:id` | 204, also when repeated | 404 |
| `POST /api/notes/:id/undelete` | 200 note | 404 |

## Versions and publishing 🔒 (HUB-04) 🟡

| Endpoint | Success |
|---|---|
| `GET /api/notes/:id/versions` | 200 list |
| `POST /api/notes/:id/versions` `{ label }` | 201 version from the current draft |
| `POST /api/notes/:id/versions/:versionId/restore` | 200 draft; the draft it replaces is saved as a version first |
| `POST /api/notes/:id/publish` `{ versionId }` | 200 `{ slug }` |
| `POST /api/notes/:id/unpublish` | 204 |

Public page 🌐: `/n/:slug` shows only the published version.

🌐 public · 🔒 signed in, own data only. Everything that calls Claude is admin only.
