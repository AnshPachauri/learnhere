# Feature map

One row per feature a person can use, with the cheapest real proof that it works. Leave the proof blank rather than invent one.

| Feature | How a person reaches it | Proof | Ticket |
|---|---|---|---|
| Commits, pushes and risky commands are stopped | Claude Code tries one | `npm run test:setup` | HUB-00 |
| The wrong Node version is noticed | Run the checks on Node 25 | `npm run check` fails and names the right version; `tests/setup/validate-setup.test.mjs` | HUB-00B |
| Setup files stay valid | Every PR | `npm run check` | HUB-00 |
| The home page opens | Go to `/` | `npm run dev`, then open http://localhost:3000 and see the LearnHere heading | HUB-00B |
| A bad environment variable stops the app with a clear message | Start the app without `DATABASE_URL` | `src/server/parse-env.test.ts`; in a copy without `.env.local`, `npm run dev` exits and names the variable | HUB-00B |
| The local database keeps its data | `npm run db:up`, `npm run db:down` | Write a row, run `db:down` then `db:up`, read it back | HUB-00B |
| Database types match the contract | Change `src/server/prisma/contract.prisma` | `npm run check:contract` fails until `npm run contract:emit` is run | HUB-00B |
| The health check shows whether the database is up | `GET /api/health` | 200; run `npm run db:down`, get 503; run `npm run db:up`, get 200 again without restarting the app | HUB-00B |
| Tests never touch the development database | `npm run test`, also while `npm run dev` is running | `tests/helpers/test-database.test.ts` | HUB-01 |
| A database that stops answering cannot hang the app | Any database query | `src/server/db-time-limit.test.ts` | HUB-01 |
| The database refuses bad people data, whatever our code does | Any insert into `users` | `tests/database/users-table.test.ts` | HUB-01 |
| Migrations reach the local database, whole or not at all | `npm run db:migrate` | Run it twice, both succeed; `tests/database/apply-migrations.test.ts` | HUB-01 |
| Ansh can add an admin, and nobody is promoted by accident | `npm run db:add-admin -- <email> "<name>"` | `tests/database/add-admin.test.ts` | HUB-01 |
| Ansh can migrate Neon and add an admin there, and sees everything before it happens | `npm run db:migrate:neon -- preview`, `npm run db:add-admin:neon -- preview <email> "<name>"` | `tests/database/neon-commands.test.ts`, `tests/database/migrate-with-confirmation.test.ts`; on Neon preview, 31 December 2026, Ansh saw: the pooled string refused, the SQL shown first, the migration applied, a second run saying "Nothing is waiting", and the admin command refused when the wrong name was typed. The production string was not tried on Neon; `tests/database/neon-database.test.ts` covers it | HUB-01 |
| Database passwords never appear in command output | Paste a wrong string, or make a migration fail | `tests/database/terminal.test.ts`, `tests/database/migration-errors.test.ts` | HUB-01 |
| A contract change without a migration is noticed | Change the contract and run the checks | `npm run check:migrations`; `tests/database/check-migrations.test.ts` | HUB-01 |
| API errors have one shape and never show why they happened | Open `/api/nope` | 404 `ROUTE_NOT_FOUND`, with the same ID in the body and the `X-Request-Id` header; `src/server/http/*.test.ts` | HUB-00B |
| Code cannot skip a layer or the API wrapper | Import Prisma in a page, or write a route without `apiRoute` | `npm run check` fails and says what to use instead; `npm run test:setup` | HUB-00B |
| A deployment without a valid `DATABASE_URL`, or with the other environment's database, fails before it is built | Deploy on Vercel | `tests/setup/deploy.test.mjs`; without the variable, `npm run build:vercel` stops and names it. On Vercel itself: step 0.5b | HUB-00B |

## Decided, not built yet

The proof each one will need. A row moves to the table above when it is built and its proof has run.

| Feature | How a person reaches it | Proof it will need | Ticket |
|---|---|---|---|
| Claude features are locked for users | Press a Claude button as a USER | "You are not the admin" on the screen, and `ADMIN_ONLY` from the API | HUB-10 |
| Pages inside pages | The tree in the Notes tab | Two moves at once never make a loop; undo restores all | HUB-02 |
| Write on the page with a "/" menu | Open a page, type "/" | Write, refresh, and the text is there; the same by keyboard only | HUB-03 |
| Private images | Drop an image on a page | Another user and a visitor get 404 | HUB-03C |
| Publish one page only | Publish on a page with pages inside | A visitor opens it, and gets 404 for the pages inside | HUB-04B |
| Whiteboard | "/" and whiteboard, or the Whiteboards tab | 500 elements reopen identical; the tab lists only my boards | HUB-06 |
| Limits | Go past one as a USER | Parallel requests stop exactly at the limit; reading and deleting still work | HUB-08 |
| Import files, or a Notion export | Import on a page | Import twice, no copies; a hostile file saves nothing | HUB-09, HUB-09B |
| Write with Claude | The chat on a page | Change the text, then press Keep: both texts survive | HUB-16 |
| Video to notes | Paste a YouTube link in Videos | Save a round twice: one page, linked to the video | HUB-11 to HUB-12B |
| Sign up, only when the setting is on | Log in with an unknown Google account | Off: refused, no new row. On: one USER, also with two logins at once | HUB-08B |
| Build with Claude | The button on a board | An answer with positions or code is refused; Discard leaves the board as it was | HUB-34 |
