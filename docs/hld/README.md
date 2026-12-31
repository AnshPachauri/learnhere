# HLD

The source of truth for flows. Names follow `docs/schema.md` and `docs/contracts/api.md`.

✅ approved · 🟡 draft, needs Ansh's yes · ⬜ written when we reach it

| File | Component | Ticket | Status |
|---|---|---|---|
| `docs/hld/00-request-path.md` | What every request goes through | HUB-00B | ✅ errors and logs · 🟡 origin, login, input |
| `docs/hld/01-auth.md` | Login and roles | HUB-01 | 🟡 |
| `docs/hld/02-notes.md` | Notes, blocks, autosave | HUB-02 | 🟡 |
| Editor, versions, search, whiteboard, backup | | HUB-03 to 07 | ⬜ |
| `docs/hld/10-ai.md` | `runAI()`, the note pipeline, tasks and tools | HUB-10 | 🟡 |
| Live boards and replay | | HUB-31 to 33 | ⬜ |

## Stack

| Part | Choice | Status |
|---|---|---|
| Runtime | Node 26 | ✅ |
| App | Next.js, TypeScript | ✅ |
| Database | Postgres 18 on Neon, Docker locally; Prisma 8 | ✅ |
| Validation | Zod | ✅ |
| Tests | Vitest | ✅ |
| Screen tests | Playwright | 🟡 |
| Hosting | Vercel | ✅ |
| Whiteboard | Excalidraw | 🟡 |
| Login, file storage, note editor | | ❓ |

### Why these choices

- **Postgres, not MongoDB:** notes, versions, blocks, sources and recall questions are closely related, and the database can enforce those links.
- **Postgres 18:** Neon's default for new projects, and the same major version runs locally.
- **Prisma 8, although it is new:** it became stable on 22 December 2026. Starting on 7 would mean a large migration later, because 8 replaces the generated client with a contract. The cost is more packages and fewer guides. **Review this choice at the end of HUB-01.**
- **Prisma packages share one exact version:** they only work together on the same release, so upgrade them all at once.
- **Node 26, one version everywhere:** pinned in `.nvmrc`, which CI reads, and in `engines`. Prisma 8 and Vitest 5 do not support Node 25.
- **TypeScript stays on 6.0.x:** `eslint-config-next` 16.5 and `typescript-eslint` 8 need a version below 6.1.
- **ESLint stays on 9:** `eslint-plugin-react` 7, which `eslint-config-next` brings in, supports ESLint up to 9. ESLint 9 no longer gets updates, so move to 10 as soon as that plugin allows it.
- **Next.js may not edit `AGENTS.md`:** `next dev` adds its own rules there by default, which breaks the 60-line limit. Both switches are off in `next.config.ts`.

Before upgrading TypeScript or ESLint, run `npm view eslint-config-next peerDependencies` and `npm view eslint-plugin-react peerDependencies`.

## Configuration

- Variables are listed in `src/server/parse-env.ts` and `.env.example`. Add one only when the step that needs it is built.
- The check runs when the server starts, in the Node.js runtime. A bad variable stops the app and shows its name and the problem, never its value.
- `npm run build` does not run the check, so CI needs no secrets. The Vercel build does: see Deployment. Call `getEnv()` inside a function, never while a file is being imported.
- Only `src/server/env.ts` reads app variables from `process.env`. It is server only, and lint blocks `process.env` elsewhere in `src`, which also rules out `NEXT_PUBLIC_` variables. Importing `node:process` is blocked too.

## Database

- `npm run db:up` starts Postgres from `compose.yaml` on port 5433 and waits until it is healthy. `npm run db:down` stops it and keeps the data. CI must use the same file.
- The contract is `src/server/prisma/contract.prisma`. After changing it, run `npm run contract:emit` and commit `contract.json` and `contract.d.ts` with it. `npm run check` fails if they are out of date.
- Prisma commands read `.env.local` through `prisma.config.ts`. A variable already set in the shell wins.
- One connection pool is kept on `globalThis`, so a hot reload in development does not open new connections.
- Waiting for a connection takes at most 3 seconds. Queries have no time limit yet: a database that logs in and then goes silent would hang a normal query. ❓ Decide a limit before the first real query in HUB-01.
- Health checks that arrive together share one connection. The limit of 3 seconds covers connecting and the query, and a connection that fails or times out is closed, not reused.
- Logs show at most the database error code, never the host, user, password or message.
- Database tests use a real Postgres and the values in `.env.example`, never `.env.local`.
- Test files run in parallel and share the database with `npm run dev`. A test may end only connections it opened, found by backend pid, never by name.
- Inside `src`, only repositories and `src/server/db.ts` may import Prisma. Lint checks this.

## Deployment

Click list, rollback and safety rules: `docs/deploy.md`.

- `vercel.json` sets the region and the build command. Only Vercel reads it, so local work and GitHub CI are unaffected.
- Vercel runs `npm run build:vercel`: `scripts/check-deploy-env.mjs` first, then the normal build. The check calls `parseEnv`, then adds two rules for deployments only: not localhost, and `sslmode=verify-full`.
- Functions run in Singapore, next to the database. Neon has no region in India.
- The app uses Neon's pooled connection string. Previews use a second Neon project, so they never see real notes.
- Each running copy of the app holds at most 5 connections and closes one after 5 idle seconds, everywhere.
- `attachDatabasePool` keeps a Vercel function awake until its idle connections are closed. Outside Vercel it does nothing when a connection is released.
- Anyone can call `/api/health` and keep the free database awake. Accepted for now. Revisit when the site is shared publicly.
- ❓ Places in production logs point to compiled files, not our source. Revisit when a production error cannot be located from its request ID, route, type and code.

## Layers

| Layer | Folder | Does | May import, besides its own folder |
|---|---|---|---|
| Pages and routes | `src/app` | HTTP in and out only | components, HTTP, services, shared |
| Components | `src/components` | Screens | shared |
| HTTP | `src/server/http` | The wrapper every API route uses, and safe error logs | shared, server helpers |
| Services | `src/server/services` | Rules and access checks | repositories, AI, shared, server helpers |
| AI | `src/server/ai` | The only code that calls Claude | repositories, shared, server helpers; the Claude SDK |
| Repositories | `src/server/repositories` | The only code that uses Prisma, through `src/server/db.ts` | `db.ts`, shared, server helpers; Prisma and `pg` |
| Database | `src/server/db.ts` | The connection pool and Prisma client | contract files, server helpers; Prisma and `pg` |
| Contract files | `src/server/prisma` | The database contract and its generated files | nothing |
| Server helpers | other files directly in `src/server` | Config and small helpers | shared |
| Shared | `src/shared` | Zod schemas, types, error codes | nothing |
| Startup | `src/instrumentation.ts` | Checks before the server starts | server helpers |

- Lint enforces this table, for every kind of import, through `eslint-rules/layers.mjs`. Change the table, the rule and `tests/setup/layer-rule.test.mjs` together.
- A `src` file outside these folders fails lint, and so does one that is not `.ts` or `.tsx`. Imports use relative paths. Test files are free to import anything.
- Every `route.ts` uses `apiRoute`, with the pattern of its own folder. `eslint-rules/api-route.mjs` checks this.
- `eslint-disable` comments have no effect in this project.

## How to write one

1. A Mermaid flowchart for each flow, with the error responses in it
2. Rules, one line each
3. What happens on a repeat request, two at once, and a failure halfway
4. Open questions, marked ❓
