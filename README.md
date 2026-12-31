# LearnHere

Capture, understand, revise and teach, in one app.

## Status

Live at https://learnhere-akp.vercel.app.

HUB-01, login and roles, is in progress. One deployment proof from HUB-00B, the rollback, is left and must pass before real notes are stored. The app has a home page, its checks and a config check at startup. `GET /api/health` shows whether the database is up. No login or notes yet.

## First-time setup

You need Node 26, Docker, Git and Claude Code. `.nvmrc` pins the version: run `fnm use` or `nvm use`.

1. Clone the repo and run `npm ci`.
2. Start Docker, then run `npm run db:up`. It ends with `Healthy`.
3. Run `npm run check`. Every line should say `ok`.
4. Run `cp .env.example .env.local`, then `npm run db:migrate` to create the tables. Start the app with `npm run dev` and open http://localhost:3000.
5. Open Claude Code in this folder and trust the folder when asked.
6. Run `/build-ticket` with the ticket ID. It shows a plan and waits for you.

## The loop

`/build-ticket` → plan → you approve → one step → you try it → you commit → "next"

When a ticket's last step is approved, push the branch and open the PR yourself.

## What is where

| Path | What it does |
|---|---|
| `AGENTS.md` | Shared rules. `CLAUDE.md` loads it |
| `CLAUDE.local.md` | Ansh's personal rules and always-loaded docs. Not in Git |
| `docs/build-plan.md` | Small steps, each with a "done when" |
| `docs/hld/` | Flows. The source of truth |
| `docs/design.md` | Colours, font and rules for every screen |
| `docs/schema.md`, `docs/contracts/` | Data and API |
| `docs/TICKETS.md` | Everything planned, in order |
| [`docs/deploy.md`](docs/deploy.md) | Putting the app online, and rolling back |
| `.claude/skills/` | Commands you type, such as `/build-ticket` |
| `.claude/agents/` | Helpers with a fresh view: tests, code review, security review |
| `.claude/hooks/` | Stops commits, pushes and destructive commands |
| `src/app/` | Pages and routes |
| `scripts/` | The checks that `npm run check` and CI run |

The command hook prevents common accidents. It compares the text of shell commands with known patterns, so it cannot catch every trick: a script, a variable or an unusual spelling gets past it. It does not see other tools, such as a connected Vercel or GitHub integration. It is not a security sandbox. Read what you approve, and keep production secrets off this machine.
