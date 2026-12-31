---
name: learn-mistake
description: Turn a mistake into an automatic check so it cannot happen again. Use when Ansh corrects the same thing twice or a review finds a repeat problem.
argument-hint: "[what went wrong]"
---

# Learn from: $ARGUMENTS

1. State the mistake in one sentence, and the cause, not only the symptom.
2. Pick the first option that can catch it:
   1. A type or design that makes it impossible
   2. A test
   3. A lint rule or a script in `scripts/checks.json`
   4. A rule in `.claude/hooks/guard-command.mjs`, for a dangerous command
   5. One line in `AGENTS.md`, only if nothing above can check it
3. Show the new check failing on the mistake, then passing on the fix.
4. Run `npm run check`.
