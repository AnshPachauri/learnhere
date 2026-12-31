# API contract

✅ decided · 🟡 proposed, needs Ansh's yes · ❓ open question

## Conventions 🟡

- JSON only. Unknown fields are refused, at any depth. A client can never send `role` or `ownerId`.
- Errors ✅: `{ "error": { "code": "NOTE_NOT_FOUND", "message": "...", "details": {}, "requestId": "..." } }`
- Every answer built by our API routes has an `X-Request-Id` header. The server makes the ID and ignores one sent by the browser. Redirects made by Next.js do not have it.
- Lists: `?cursor=&limit=` (1 to 50, default 20) → `{ items, nextCursor }`
- Origin check ✅: `POST`, `PUT`, `PATCH` and `DELETE` need an `Origin` header with our own site. A missing or different one gets 403 `BAD_ORIGIN`.

| Any route | Code |
|---|---|
| 400 | `VALIDATION_ERROR`, listing every bad field at once |
| 401 | `LOGIN_REQUIRED` |
| 403 | `ADMIN_ONLY` ("You are not the admin"), `BAD_ORIGIN` |
| 404 | `ROUTE_NOT_FOUND`, for any method |
| 405 | `METHOD_NOT_ALLOWED`, with the allowed methods in the `Allow` header |
| 429 | `TOO_MANY_REQUESTS`, with `Retry-After` (HUB-08) 🟡 |
| 500 | `INTERNAL_ERROR`, always a generic message |

## Health

`GET /api/health` 🌐

| Database | Answer |
|---|---|
| Up | 200 `{ "status": "ok", "db": "up" }` |
| Down | 503 `{ "status": "error", "db": "down" }`, within 3 seconds |

Never cached. Says nothing about why the database is down.

## Login (HUB-01) 🟡

Flow and cookies: `docs/hld/01-auth.md`. The browser opens the first two as pages, so they answer with redirects, not JSON errors.

| Endpoint | Success | Problem |
|---|---|---|
| `GET /api/auth/login?returnTo=` 🌐 | 302 to Google. A `returnTo` outside our site is replaced by `/` | 303 to `/login?error=failed` |
| `GET /api/auth/callback` 🌐 | 303 to the return page, with the session cookie | 303 to `/login?error=` and one of the values below |
| `POST /api/auth/logout` 🌐 | 204, also when signed out | 403 `BAD_ORIGIN` |

| `error` | Meaning |
|---|---|
| `expired` | The login took too long, was opened twice, or did not start here |
| `failed` | Google could not be reached, or its answer was not valid |
| `refused` | This account may not come in. The page does not say why |

HUB-08B adds two values: "New accounts are not open yet" and "LearnHere is full right now".

## Pages 🔒 (HUB-02) 🟡

A page is a `note` in the API. The draft joins these answers in HUB-02B.

| Endpoint | Success | Errors |
|---|---|---|
| `GET /api/notes` | 200 list of all live pages, newest first: id, title, parentId, updatedAt, isPublished | |
| `GET /api/notes?parentId=` an ID or `root` | 200 list of one level of the tree, in order, with `hasChildren` | 404 `NOTE_NOT_FOUND` |
| `POST /api/notes` `{ title, parentId }` | 201 page, last in its level | 404 for the parent |
| `GET /api/notes/:id` | 200 page and draft | 404 |
| `PATCH /api/notes/:id` `{ title }` | 200 page | 404 |
| `POST /api/notes/:id/move` `{ parentId, beforeId }` | 200 page. Without `beforeId` it goes last | 404 for any of the three · 409 `MOVE_INSIDE_ITSELF` |
| `DELETE /api/notes/:id` | 204, with the pages inside it; also when repeated | 404 |
| `POST /api/notes/:id/undelete` | 200 page, with everything deleted together with it | 404 |

## Page content 🔒 (HUB-02B) 🟡

| Endpoint | Success | Errors |
|---|---|---|
| `PUT /api/notes/:id/draft` `{ revision, blocks }` | 200 `{ revision }` | 404 · 409 `DRAFT_CONFLICT` with the saved draft · 413 `PAGE_TOO_LARGE` |

The title is not part of the draft: renaming works from the tree too, and must not cause a conflict.

## Images 🔒 (HUB-03C) 🟡

| Endpoint | Success | Errors |
|---|---|---|
| `POST /api/notes/:id/images`, with the file itself as the body | 201 `{ id }` | 404 · 413 `IMAGE_TOO_LARGE` · 415 `IMAGE_TYPE_NOT_ALLOWED` |
| `GET /api/images/:id` | the image, never stored in a shared cache | 404 |

## Limits (HUB-08) 🟡

Any request that would go past a limit gets 409 `LIMIT_REACHED`, with `details: { limit, used, max }`. Reading and deleting never get it.

## Versions and publishing 🔒 (HUB-04, HUB-04B) 🟡

| Endpoint | Success |
|---|---|
| `GET /api/notes/:id/versions` | 200 list |
| `POST /api/notes/:id/versions` `{ label }` | 201 version from the current draft and title |
| `POST /api/notes/:id/versions/:versionId/restore` | 200 draft; the draft it replaces is saved as a version first |
| `POST /api/notes/:id/publish` `{ versionId }` | 200 `{ slug }`. Admin only at first. Never publishes the pages inside it |
| `POST /api/notes/:id/unpublish` | 204 |

Public page 🌐: `/n/:slug` shows only the published version and its images. A link to a private page shows neither title nor address.

## Written with their HLD

| Part | Already decided ✅ | Ticket |
|---|---|---|
| Whiteboards | each belongs to a page; one list of all my boards; saved with a revision, like a draft | HUB-06 |
| Import | nothing is saved before the last request; all chosen notes or none; twice makes no copies | HUB-09 |
| Write with Claude | the answer is a suggestion; Keep uses the page endpoints above, so there is no "save" for Claude | HUB-16 |
| Videos | takes a YouTube link only and keeps its video ID; saving a round twice returns the same page | HUB-11, HUB-12B |
| Build with Claude | shapes, connections and groups only; a position, colour, SVG or code is refused | HUB-34 |

🌐 public · 🔒 signed in, own data only. Everything that calls Claude is admin only.
