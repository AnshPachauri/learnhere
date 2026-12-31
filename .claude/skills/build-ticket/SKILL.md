---
name: build-ticket
description: Build one ticket from docs/TICKETS.md, one approved step at a time.
argument-hint: "[HUB-02]"
disable-model-invocation: true
---

# Build ticket $ARGUMENTS

You are the orchestrator. You write the code yourself and use helper agents only where a fresh view matters. Ansh approves every step and makes every commit.

## Before any code

1. Read the ticket in `docs/TICKETS.md`, its steps in `docs/build-plan.md` and its HLD. Its dependencies must be merged. If one is not, name it and stop.
2. No HLD or no steps yet? Write them, along with the changes to `docs/schema.md` and `docs/contracts/api.md`. Show them and stop.
3. Collect the 🟡 and ❓ items this ticket needs. For each, explain the trade-off, give your pick and ask. Record the answers in the docs.
4. Create the branch from the latest `main`: `feat/hub-02-short-name`.

## For each step

1. **Find** the first step that is not ✅. If one is 🔨, continue it. Check `git status` for earlier uncommitted work and never discard it.
2. **Plan:** the idea first, then files, data, who may do what, and what happens on a repeat or a failure. Name any library you want and why. **Stop and wait for approval.**
3. **Tests first.** See them fail for the right reason. HIGH RISK ticket: use the `test-writer` agent.
4. **Build** the smallest change that passes. Nothing from the next step.
5. **Check and prove:** `npm run check`, then the `prove-it` skill.
6. **Update** any doc this step made untrue, and `docs/FEATURE_MAP.md`.
7. **Show the step** in the format given in `docs/build-plan.md`. **Stop and wait for "next".**
8. On "next", mark the step ✅ and plan the following one. If the finished step is not committed yet, remind him once.

## After the last step

1. Start `code-reviewer` on the whole ticket. If it touches login, private data, AI, uploads or public pages, start `security-reviewer` at the same time. Give them only the ticket ID.
2. Confirm each finding in the code. Show Ansh the real ones with your fix, and wait for his yes before fixing. Each fix starts with a failing test.
3. HIGH RISK: review the fixes once more. Never more than two rounds.
4. Give Ansh the PR text, using the template in `.github/`. He pushes, opens and merges.

Never weaken a check or skip a failing test. After three real attempts at the same failure, stop and explain what you tried.
