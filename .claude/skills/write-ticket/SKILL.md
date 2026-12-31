---
name: write-ticket
description: Turn an idea, bug or planned ticket into a small ticket with checkable acceptance criteria.
argument-hint: "[idea, bug or ticket ID]"
disable-model-invocation: true
---

# Write a ticket for: $ARGUMENTS

1. Read `docs/PRODUCT.md` and `docs/TICKETS.md`. If the idea is on the "Not building" list or does not help the core loop, say so first.
2. Ask only the questions whose answers change the ticket. Three at most.
3. Write it in the same shape as the Phase 1 tickets:
   - ID and name, with HIGH RISK if it touches login, access, cost or can lose notes
   - Depends on
   - AC: what a person can do or see, each one checkable
   - Tests: the edge cases most likely to break
4. If it cannot be reviewed in one sitting, split it.
5. Show it to Ansh. Add it to `docs/TICKETS.md` only after he approves. Do not start building.
