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
| 0.5b | Vercel and Neon (Ansh connects the accounts, after the PR is merged) | Proven: the health check passes on the live URL; a preview uses its own database; a missing variable and a wrong `sslmode` fail the build; `main` accepts changes only through a PR with a green `check`. One proof is left, the rollback, in step 2.0 | 🔨 |

## HUB-01: Login and roles

Design: `docs/hld/01-auth.md`

| Step | What | Done when | Status |
|---|---|---|---|
| 1.1a | A separate test database; a 5 second query limit; CI actions that run on Node 24 | Tests never write to the database `npm run dev` uses, and refuse to run against any other; a Prisma query on a silent database fails within 5 seconds, its connection is closed and the next query works; the CI run shows no annotation | ✅ |
| 1.1b | `users` table, the first migration, `npm run db:migrate` and `npm run db:add-admin` for the local database | Both commands refuse a database that is not on this machine; running either twice changes nothing the second time; the command guard allows Claude only these two; `npm run check` fails when the contract changed without a migration | ✅ |
| 1.1c | The same two commands for Neon, run only by Ansh; the deployment check also checks the database name | Each command shows the host and database name, never the password, and waits for the typed environment name; it refuses a pooled host, a missing `sslmode=verify-full` and the other environment's string; the command guard stops Claude from running them | ✅ |
| 1.2a | Design of the login page and the signed-in layout, made by Ansh. Can happen beside 1.2b. Rules: `docs/design.md` | Ansh gives the design files; no styled screen is built before that | ⬜ |
| 1.2b | `sessions` table, Google login and logout on the server, origin check | Every arrow in `docs/hld/01-auth.md` has a test; a known email gets in; an unknown or unverified one, a first login to an existing user where Google is not the authority for the email, or a second Google account with the same email, is refused and creates nothing; every login has a new token; after logout the old cookie no longer finds a session; another site's request gets `BAD_ORIGIN`, checked in `apiRoute`; the cookies work in a real browser; if login needs `src/proxy.ts`, the layer table, rule and test change together | ⬜ |
| 1.2c | The login page and a logout button, from the design files of 1.2a; the colours and font of `docs/design.md` | A person can log in, sees a clear message for each `error`, and can log out | ⬜ |
| 1.3 | `requireUser` and `requireAdmin` on the server | Signed out → 401; signed-in user on an admin route → 403; sending `role: ADMIN` changes nothing | ⬜ |
| 1.4 | Signed-in layout with an empty dashboard, from the design files; switching between dark and light | Signed-out visitors go to login and come back to the page they wanted; errors thrown by pages are logged without private data; other sites cannot show our pages in a frame | ⬜ |

## HUB-02: Pages and their tree

Design: `docs/hld/02-notes.md`

| Step | What | Done when | Status |
|---|---|---|---|
| 2.0 | The last proofs of 0.5b, before any real note is stored. Table: `docs/deploy.md` | Done: a wrong database string failed the deployment while the live site kept answering; the health check passed after the database had slept. Open: a rollback and the way back; then 0.5b is ✅. Also open: one practice restore of the preview database | 🔨 |
| 2.1 | `notes` table with parent and position | The database itself refuses a child with another owner than its parent | ⬜ |
| 2.2 | Create and list pages: one level of the tree, and all pages | Only my pages are listed; paging never repeats or skips one; a request body that is not valid JSON gets 400 `VALIDATION_ERROR`, not a 500 | ⬜ |
| 2.3 | Open and rename one page | Another user's page → 404; `apiRoute` passes route parameters, such as the page ID, to the handler | ⬜ |
| 2.4 | Reorder and move | A page never ends up inside itself or its own children, even with two moves at once; moving into another user's page → 404 | ⬜ |
| 2.5 | Delete and undo, with the pages inside | Deleted pages leave every list; undo brings back exactly the pages deleted together; a page created inside while its parent is deleted is refused or deleted too | ⬜ |
| 2.6 | The Notes tab: the tree and the list of all pages, from the design files | Every action above works by mouse and by keyboard | ⬜ |

## HUB-02B: Page content and safe saving

| Step | What | Done when | Status |
|---|---|---|---|
| 2B.1 | Choose the editor library. No app code | Ansh approves a comparison against the needs in `docs/TICKETS.md`; the stored shape of a block is written in `docs/schema.md` | ⬜ |
| 2B.2 | `drafts` table, block types and limits | Each block type accepts good content and refuses bad content; a page over 200 KB is refused | ⬜ |
| 2B.3 | Save the draft with a revision number | Two tabs saving from the same revision: one wins, the other gets `DRAFT_CONFLICT` and both texts survive; a test fails if `apiRoute` drops the error `details` | ⬜ |

Steps for later tickets are written when we reach them, after their HLD is approved.
