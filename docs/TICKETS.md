# LearnHere: build tickets

Repo: `learnhere`. Built with Claude Code.

## How we build

1. One ticket = one branch = one PR, in dependency order. Run `/build-ticket HUB-XX`.
2. HLD, schema and contract first. Then small steps from `docs/build-plan.md`: plan, approval, failing tests, code, proof, stop, "next".
3. After the last step: all checks green and a fresh review of the whole ticket.
4. Every repeated mistake becomes a test or a check.
5. Unclear about access, cost or data loss: stop and ask.
6. Ansh commits, pushes, merges and deploys. Claude never does.

One review round by default. Two for tickets marked HIGH RISK.

## Phase 0: Claude Code setup

- **HUB-00: Agent setup**
  - Status: merged
  - Depends on: none
  - AC: `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md`, HLDs, schema, contract and build plan exist; skills, review agents, permissions and the command hook are in place; one command runs all setup checks on macOS and Linux; CI runs the same command.
  - Tests: commit, push, PR creation and merge, database reset, throwing away uncommitted work and reading `.env` from the shell are blocked; normal commands are allowed.

- **HUB-00B: App scaffold**
  - Depends on: HUB-00
  - AC: Next.js, TypeScript strict, Prisma and a test runner work locally; lint, types, tests, build and the layer check are added to `scripts/checks.json`; a health page shows the app and database are up; Ansh connects Vercel and Neon.
  - Proof: importing Prisma from a page fails the checks, then is reverted.

## Phase 1: a notes app worth using daily

- **HUB-01: Login and roles** (HIGH RISK)
  - Depends on: HUB-00B
  - AC: one login page, with Google; its mockup is approved before it is built; `role` is `ADMIN` or `USER`, default `USER`; the role is read on the server only; the admin is added by a command, never by an API; public signup is off; migrations reach Neon only through a command Ansh runs.
  - Tests: a request that sends `role: ADMIN` changes nothing; a signed-out request to a private route gets 401.

- **HUB-02: Notes as blocks** (HIGH RISK)
  - Depends on: HUB-01
  - First: the three deployment proofs left from step 0.5b, before any real note is stored.
  - AC: create, read, edit, reorder and delete notes made of blocks (heading, text, code, LaTeX, Mermaid, image); autosave; every query checks the owner.
  - Tests: user A opening user B's note gets 404; two tabs saving the same note never lose work silently.

- **HUB-03: Editor and live preview**
  - Depends on: HUB-02
  - AC: edit and preview in one screen; code highlighting, LaTeX and Mermaid render; broken Mermaid shows an error in that block, not a blank page.
  - Tests: script tags inside a note never run.

- **HUB-04: Versions, restore and publish**
  - Depends on: HUB-02
  - AC: draft → version → published; restore any version; readers see only the published version until Publish is pressed again.
  - Tests: editing after publishing does not change the public page; restoring creates a new version and deletes nothing.

- **HUB-05: Organise and find**
  - Depends on: HUB-02
  - AC: folders, tags, full-text search, Ctrl+K command bar.
  - Tests: search never returns another user's notes.

- **HUB-06: Solo whiteboard inside a note**
  - Depends on: HUB-02
  - AC: Excalidraw board saved as a block; full-screen teach mode; HLD icon set; preview image in the note.
  - Tests: a board with 500 elements saves and reopens identical.

- **HUB-07: Today page and backup**
  - Depends on: HUB-05, HUB-06
  - AC: Today shows recent and unfinished notes; daily Markdown and board export to a private GitHub repo.
  - Tests: running the backup twice with no changes creates no commit; a failed backup is shown on Today.

**Gate:** use Phase 1 for real notes for one week before Phase 2.

## Phase 2: video to notes

Design: `docs/hld/10-ai.md`.

- **HUB-10** AI gateway `runAI()` and task registry (HIGH RISK): admin check, cost limit safe under parallel calls, cost log
- **HUB-11** Transcript capture from Ansh's own PC or browser, plus manual paste
- **HUB-12** Orchestrated note pipeline: outline, then draft blocks, with timestamps beside the player
- **HUB-13** Refine one block, compare old and new, accept or reject
- **HUB-14** Source check: each AI block links to a timestamp or is marked "added by AI"
- **HUB-15** Doubt parking

## Phase 3: learn

- **HUB-20** Recall questions and spaced repetition
- **HUB-21** Mistake log and mastery map
- **HUB-22** Import the DSA Vault from Notion

## Phase 4: teach

- **HUB-30** Mermaid to editable shapes
- **HUB-31** Board event format and snapshots (HIGH RISK)
- **HUB-32** Live rooms, cursors, view and edit access
- **HUB-33** Voice recording and replay
- **HUB-34** AI diagrams through `runAI()`

## Phase 5: connect

- **HUB-40** GitHub project sync
- **HUB-41** Blog reader (RSS)
- **HUB-42** Ask my notes: the first tool-using agent, read-only
- **HUB-43** Backlinks and graph

Phases 2 to 5 get an HLD and full acceptance criteria when we reach them.

## Decisions waiting for Ansh

1. Learning first, with teaching as a mode on top? (proposed: yes)
2. How versions store blocks. (proposed: unchanged blocks are shared between versions)
3. The other 🟡 and ❓ items in `docs/schema.md`, `docs/contracts/api.md` and `docs/hld/`, each before the step that needs it.
