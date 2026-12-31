# Build plan: one step at a time

Each step is small, runs on its own, and is shown to Ansh before the next one starts. Do not build ahead.

Status: ⬜ not started · 🔨 in progress · ✅ approved by Ansh

## How a step is presented

1. **What changed**, in simple words, and why this way
2. **Files** touched
3. **Try it:** the exact thing to click or run, and what should happen
4. **Proof:** checks and tests that ran, and anything that did not
5. **Commit message** to use
6. Stop, and wait for "next"

## HUB-00B: App scaffold

| Step | What | Done when | Status |
|---|---|---|---|
| 0.1 | Next.js + TypeScript strict, lint, format, Vitest | A home page opens; `npm run check` also runs format, lint, types, tests and build | ✅ |
| 0.2 | Environment config checked with Zod | A missing variable stops the app with a clear message that never prints a value | ✅ |
| 0.3a | Local Postgres in Docker, Prisma config, empty contract, command guard rules | `npm run db:up` starts a healthy database and data survives `npm run db:down`; the checks fail when the generated contract files are out of date | ✅ |
| 0.3b | `db.ts`, `GET /api/health`, database tests, CI | Returns `{ status: "ok", db: "up" }`; with the database stopped, 503 and `db: "down"` within 3 seconds; 20 calls against a silent database leave no stuck connections; CI starts the database with `npm run db:up`; with it off, `npm run check` says "run npm run db:up" | ✅ |
| 0.4a | Error shape, error codes, one wrapper for every API route, safe logging, unknown API paths | An unknown API route returns `ROUTE_NOT_FOUND`; an unexpected error returns a generic 500 whose request ID is in the log, and its message is in neither | ✅ |
| 0.4b | Layer rule and wrapper rule, with their tests | Importing Prisma from a page fails the checks; so does an API route without the wrapper, or with a route pattern that does not match its folder | ✅ |
| 0.5a | Deployment code: Vercel region and build command, a variable check before the Vercel build, pool settings for Vercel, `docs/deploy.md` | `npm run build:vercel` fails on a missing or invalid variable without printing it; GitHub CI still passes without secrets; nothing changes in local work | ✅ |
| 0.5b | Vercel and Neon (Ansh connects the accounts, after the PR is merged) | The health check passes on the live URL, also after the database has slept; a missing or invalid variable fails the deployment while the live site keeps working; a rollback and the way back were tried; `main` accepts changes only through a PR with a green `check` | ⬜ |

## HUB-01: Login and roles

Design: `docs/hld/01-auth.md`

| Step | What | Done when | Status |
|---|---|---|---|
| 1.1 | A separate test database, set up before any test writes; a query time limit, decided after Neon is connected; `users` table and a command that adds the admin | Tests never write to the database `npm run dev` uses; a query on a silent database ends at the limit; running the command twice leaves one admin; decided how local migrations run and where Neon's direct string lives, and the command guard allows only that | ⬜ |
| 1.2 | Login and logout | A known email gets in; an unknown one is refused and no account is created; a request that changes data from another site gets `BAD_ORIGIN`, checked in `apiRoute`; decided how a login library's own route handler fits the wrapper and layer rules; if login needs `src/proxy.ts`, the layer table, rule and test change together | ⬜ |
| 1.3 | `requireUser` and `requireAdmin` on the server | Signed out → 401; signed-in user on an admin route → 403; sending `role: ADMIN` changes nothing | ⬜ |
| 1.4 | Signed-in layout with an empty dashboard | Signed-out visitors go to login and come back to the page they wanted; errors thrown by pages are logged without private data; other sites cannot show our pages in a frame | ⬜ |

## HUB-02: Notes as blocks

Design: `docs/hld/02-notes.md`

| Step | What | Done when | Status |
|---|---|---|---|
| 2.1 | Tables, block types and limits | Each block type accepts good content and refuses bad content | ⬜ |
| 2.2 | Create and list notes | Only my notes are listed; paging never repeats or skips one; a request body that is not valid JSON gets 400 `VALIDATION_ERROR`, not a 500 | ⬜ |
| 2.3 | Open one note | Another user's note → 404; `apiRoute` passes route parameters, such as the note ID, to the handler | ⬜ |
| 2.4 | Save the draft with a revision number | Two tabs saving from the same revision: one wins, the other gets `DRAFT_CONFLICT` and both texts survive; a test fails if `apiRoute` drops the error `details` | ⬜ |
| 2.5 | Delete and undo | Deleted notes leave every list; undo brings back the exact note | ⬜ |
| 2.6 | Plain editing screen with autosave | Text survives a refresh; going offline shows "not saved" and saves once back online | ⬜ |

Steps for later tickets are written when we reach them, after their HLD is approved.
