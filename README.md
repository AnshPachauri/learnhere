# LearnHere

Capture, understand, revise and teach, in one app.

## Status

Agent setup and design docs only. The app starts with ticket HUB-00B.

## First-time setup

You need Node 22 or newer, Git and Claude Code.

1. Put these files in the root of the empty `learnhere` repo.
2. Run `npm run check`. Every line should say `ok`.
3. Commit and push to `main`.
4. Open Claude Code in this folder and trust the folder when asked.
5. Run `/build-ticket HUB-00B`. It shows a plan and waits for you.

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
| `docs/schema.md`, `docs/contracts/` | Data and API |
| `docs/TICKETS.md` | Everything planned, in order |
| `.claude/skills/` | Commands you type, such as `/build-ticket` |
| `.claude/agents/` | Helpers with a fresh view: tests, code review, security review |
| `.claude/hooks/` | Stops commits, pushes and destructive commands |
| `scripts/` | The checks that `npm run check` and CI run |

The command hook prevents accidents. It is not a security sandbox.
