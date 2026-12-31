---
name: prove-it
description: Prove a change works by running the real app, and collect short evidence. Use before calling a step done.
---

# Prove it

Tests passing is not the same as the feature working.

1. Run `npm run check`.
2. For each feature the change touches, find its row in `docs/FEATURE_MAP.md`. No row: add one with the cheapest proof that would catch it breaking.
3. Do what a person would do:
   - Screen: open it in a browser, complete the task, take a screenshot.
   - API: send the real request, then one that should be refused.
4. Check one nearby feature that shares the changed code.
5. Report: what you ran, what happened, and the screenshot. Keep logs under 10 lines and free of secrets and private notes.

Never claim a proof you did not run. "Not run, because ..." is a valid answer.
