# LearnHere: build tickets

Repo: `learnhere`. Built with Claude Code.

✅ decided · 🟡 proposed, needs Ansh's yes · ❓ open question. Every ❓ is answered before the step that needs it.

## How we build

1. One ticket = one branch = one PR, in the order below. Run `/build-ticket HUB-XX`.
2. HLD, schema and contract first. Then small steps from `docs/build-plan.md`: plan, approval, failing tests, code, proof, stop, "next".
3. After the last step: all checks green and a fresh review of the whole ticket.
4. Every repeated mistake becomes a test or a check.
5. Unclear about access, cost or data loss: stop and ask.
6. Ansh commits, pushes, merges and deploys. Claude never does.
7. **Needs design** means Ansh gives the design files first. No styled screen is built without them. Rules: `docs/design.md`.

One review round by default. Two for tickets marked HIGH RISK.

## Order

| Phase | Tickets, in order |
|---|---|
| 1: notes | 01 → 02 → 02B → 03 → 03B → 03C → 04 → 04B → 07B → **real notes from here** → 05 → 06 → 06B → 09 → 09B → 07 → 07C → **gate** |
| 2: Claude and video | 10 → 10B → 16 → 11 → 11B → 12 → 12B → 14 → 13 → 15 |
| 3: open to others | 08 → 08B |
| 4: learn | 20 → 21 |
| 5: whiteboards | 34 → 31 → 32 → 33 |
| 6: connect | 40, 41, 42, 43 |

A letter marks a part split from the ticket with that number. IDs are names; this table is the order.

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
  - AC: one login page, with Google, built from Ansh's design; `role` is `ADMIN` or `USER`, default `USER`; the role is read on the server only; the admin is added by a command, never by an API; an unknown email is always refused; migrations reach Neon only through a command Ansh runs.
  - Tests: a request that sends `role: ADMIN` changes nothing; a signed-out request to a private route gets 401; an unknown email creates nothing.
  - ❓ Step 1.2b: which variables hold the Google keys and our own address, and how do previews start without them?
  - ❓ Step 1.2c: how do we write styles: plain CSS files, or a library?
  - ❓ Step 1.2c: which colour shows an error? Amber is reserved.

- **HUB-02: Pages and their tree** (HIGH RISK)
  - Depends on: HUB-01
  - First: the rollback proof left from step 0.5b, before any real note is stored.
  - AC: create, rename, reorder, move, delete and undo pages; a page can hold other pages; the Notes tab shows the tree and a list of all pages; deleting takes the pages inside along, and undo restores all of them; every query checks the owner.
  - Tests: user A opening, moving or moving into user B's page gets 404; two moves at once never put a page inside itself; a page created while its parent is deleted is never left hanging; undo does not bring back pages deleted earlier on their own.

- **HUB-02B: Page content and safe saving** (HIGH RISK)
  - Depends on: HUB-02
  - AC: the editor library is chosen first, because it decides how blocks are stored; blocks are checked by type; a page is at most 200 KB and 2,000 blocks, for everyone; saves carry a revision number.
  - Tests: two tabs saving the same page never lose work silently; a page of 200 KB is saved and one byte more is refused; bad content is refused and names the block.
  - ❓ Which editor library? It must be maintained, allow blocks inside blocks, keep our own data on a block (its source and timestamp), work by keyboard and on phones, and let the server check the content.

- **HUB-03: Editor**
  - Depends on: HUB-02B. **Needs the design files**
  - AC: write directly on the page, with a "/" menu; text, heading, to-do, lists, toggle, callout and link to a page; autosave shows "saved" only after the server confirms. There is no separate Markdown editor or preview.
  - Tests: script tags inside a page never run; text survives a refresh and going offline; everything works by keyboard.

- **HUB-03B: Code, formula, diagram and table blocks**
  - Depends on: HUB-03
  - AC: code is highlighted; formulas and Mermaid diagrams show their result on the page; tables can be edited.
  - Tests: a broken diagram or formula shows an error in that block, not a blank page; neither can run a script.

- **HUB-03C: Images** (HIGH RISK)
  - Depends on: HUB-03
  - AC: drop, paste or choose; caption and alt text; PNG, JPEG and WebP; 2 MB for USER, 4 MB for ADMIN, sent through our API as the file itself; hidden data, such as the place a photo was taken, is removed; an image on a private page is private too.
  - Tests: a file that lies about its type is refused; another user's image gets 404; an SVG is refused.
  - ❓ Where do images live? The storage must keep them private. Vercel Blob has 1 GB free and Neon Object Storage 5 GB; see "Free plans" under HUB-08.
  - Vercel accepts [4.5 MB in one request](https://vercel.com/docs/functions/limitations#request-body-size), so 4 MB fits. As base64 text it would grow to 5.3 MB and be refused, so it is never sent that way.

- **HUB-04: Versions and restore**
  - Depends on: HUB-03C
  - AC: save a version with a label; restore any version; the draft it replaces is saved as a version first.
  - Tests: restoring deletes nothing; unchanged blocks are stored once.

- **HUB-04B: Publish** (HIGH RISK)
  - Depends on: HUB-04. **Needs design**
  - AC: only the admin publishes at first; readers see only the published version, with its title, until Publish is pressed again; publishing a page never publishes the pages inside it; unpublishing hides the page and its images at once.
  - Tests: editing or renaming after publishing does not change the public page; a link to a private page shows neither its title nor its address; an image of the draft that is not in the published version stays private.

- **HUB-07B: Backup** (HIGH RISK)
  - Depends on: HUB-04
  - Early, because real notes exist by now and Neon's own ways back are short.
  - AC: a daily export of the admin's own pages as Markdown, with their tree and images, to a private GitHub repo. Other people's pages are never in it. HUB-06 adds boards.
  - Tests: running it twice with no changes creates no commit; a failed backup is noticed; another user's page is never exported.
  - Once it works on the live site, Ansh starts using real notes.

- **HUB-05: Find**
  - Depends on: HUB-04. **Needs design**
  - AC: tags, full-text search, Ctrl+K command bar. Folders are gone: pages hold pages.
  - Tests: search never returns another user's pages.

- **HUB-06: Whiteboard and saving**
  - Depends on: HUB-03C, HUB-07B
  - AC: a plain whiteboard built on Excalidraw, saved as a block, with a preview image on the page; every board belongs to a page, and the Whiteboards tab lists all my boards; a board is stored apart from the page, with its own size limit; one toolbar at the bottom centre: select, hand, text, pen, eraser, arrow, line, ellipse, diamond, rectangle, more shapes, "Build with Claude" (locked until HUB-34).
  - Tests: a board with 500 elements saves and reopens identical; two tabs never lose a drawing silently; the tab never lists another user's board, or one on a deleted page.
  - ❓ Can we hide Excalidraw's own toolbar through its public API, without a fork?
  - ❓ How big may one board be? Measure real drawings first.

- **HUB-06B: More shapes**
  - Depends on: HUB-06
  - AC: triangle, hexagon, slanted box, star, database, queue, cloud, person, document, sticky note and frame.
  - Tests: each shape can be resized, connected with an arrow, saved and reopened.
  - ❓ Can Excalidraw hold all of these as real shapes without a fork, or only as groups of lines?

- **HUB-09: Import text files**
  - Depends on: HUB-03B, HUB-04
  - AC: for everyone, without Claude: choose `.md` and `.txt` files, check the list, import; into the page I am on, or into a page "Imported"; all chosen notes or none; a file with the same path and content as an earlier import is skipped, also when I edited its page. HUB-08 adds counting toward the limits.
  - Tests: nothing is saved before the last step; a failure halfway leaves nothing; importing twice makes no copies; HTML and scripts in a file never run; a remote image in a file is never loaded by the server.
  - ❓ How is a large import saved as all or nothing? A database connection may be used for 5 seconds.

- **HUB-09B: Import a Notion export** (HIGH RISK)
  - Depends on: HUB-09
  - AC: a Notion export `.zip` keeps its page tree; it is unpacked in the browser, and the server checks every page again; Notion databases, which arrive as `.csv`, are listed as "not imported". The DSA Vault comes in this way.
  - Tests: file size, unpacked size and file count are limited while unpacking; a path that leaves the folder is refused; links between the pages still work.
  - ❓ Which numbers for those limits? One request to the server may hold at most 4.5 MB.

- **HUB-07: Today page**
  - Depends on: HUB-05, HUB-07B
  - AC: recent and unfinished pages, and a failed backup.

- **HUB-07C: Phone screens**
  - Depends on: HUB-07. **Needs design**
  - AC: reading, writing and finding pages work on a phone. Earlier screens must already be usable on one; this ticket makes them good.

**Gate:** real notes start after HUB-07B. When Phase 1 is complete, use all of it for one week before Phase 2.

## Phase 2: Claude and video to notes

Design: `docs/hld/10-ai.md`. Admin only, checked on the server.

- **HUB-10: AI gateway `runAI()` and task registry** (HIGH RISK)
  - Depends on: HUB-01
  - AC: admin check, saved result, monthly spending limit that is safe under parallel calls, cost log.
  - ❓ How much a month?
- **HUB-10B: Spending screen**: what was spent, on what, and what is left. **Needs design**
- **HUB-16: Write with Claude** (HIGH RISK)
  - Depends on: HUB-10, HUB-04
  - Before video, because it is the smallest use of `runAI()` and builds the Keep button that video notes need too.
  - AC: a chat on every page; it reads the current page, and the pages inside it only when chosen for that message; it suggests blocks, changes or new pages; Keep saves through the normal API.
  - Tests: it can never save, move, delete or publish; Keep never overwrites text I changed meanwhile; instructions inside a page change nothing; a USER gets `ADMIN_ONLY`.
  - ❓ How long are chats kept?
  - ❓ Which limits per message on input, output and steps?
- **HUB-11: Videos page and pasted transcript**: paste a YouTube link on the Videos page or start from a page; paste the transcript. Only YouTube links. The server may ask YouTube for the title, with an address we build from the checked video ID, on a fixed host. It never opens an address a user typed.
- **HUB-11B: Captions from my own browser**
  - ❓ Is this allowed? Read YouTube's terms first. The official captions API only works for videos I can edit.
- **HUB-12: Rounds**: outline, then draft blocks, with timestamps beside the player; as many rounds as I want, all kept
- **HUB-12B: Save a round to a page** (HIGH RISK): as a new page, or at the end of a page; "Decide later" keeps the draft in the Videos list; saving twice makes one page; if the target is gone, ask again and keep the draft
- **HUB-14: Source check**: each AI block links to a timestamp or is marked "added by AI"
- **HUB-13: Refine**: one block, or a later round, as a suggestion: compare, then keep or discard
- **HUB-15: Doubt parking**

## Phase 3: open to others

- **HUB-08: Limits** (HIGH RISK)
  - Depends on: HUB-06, HUB-09B. **Needs design** for the screen that shows them
  - AC: the numbers in `docs/PRODUCT.md`; at a limit, reading and deleting still work, and so does a save that does not make the page bigger; nothing is deleted automatically; at most 25 accounts; a daily limit on requests, beside the 60 a minute; it also counts what already exists: pages, boards, old versions, images and imports; a "Delete for good" action, because deleted pages count until then; images do not count as requests.
  - Tests: parallel requests never get past any limit, with only one place left; ADMIN is exempt, except for the size of a page and of an image; the counts are right for a user who had data before this ticket; an import past a limit saves nothing.
  - ❓ Where do we count requests? Every count in the database is one more write.
  - ❓ Which number for the daily limit? 60 a minute alone does not protect the monthly free amounts; see below.

  Free plans, read on 31 December 2026 ([Neon](https://neon.com/docs/introduction/plans), [Vercel](https://vercel.com/docs/plans/hobby), [Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing)):

  | Free amount | Our numbers at the most | Fits? |
  |---|---|---|
  | Neon database: 1 GB | 25 × 10 MB = 250 MB, plus the admin and what the database itself needs | yes |
  | Neon traffic out: 5 GB a month, then the database stops | one user opening 200 KB pages 60 times a minute reaches it in about 7 hours | **no** |
  | Vercel function calls: 1 million a month | one user at 60 a minute all month makes 2.6 million | **no** |
  | Vercel request body: 4.5 MB | one admin image is 4 MB, and an import is sent in parts | yes |
  | Vercel Blob: 1 GB, 10 GB of traffic | 25 × 20 MB = 500 MB, and the admin has no limit | only if the admin stays under about 500 MB |
  | Neon Object Storage: 5 GB, sharing the 5 GB of traffic above | the same 500 MB | space yes, traffic is the risk |

- **HUB-08B: Delete my account, then open sign-ups** (HIGH RISK)
  - Depends on: HUB-08
  - AC: a person can delete their account; signing up exists behind a server setting that is off by default; a new person is always USER; "New accounts are not open yet" and "LearnHere is full right now" may be shown, because they reveal nothing about other emails; every other refusal looks the same as before.
  - Tests: after deletion nothing of the person is left in the database or the image storage, and nobody else's data is touched; off or missing, the setting lets nobody new in; two first logins at the same moment create one user; parallel sign-ups never pass 25 accounts; `--promote` refuses an account that signed itself up, unless Google is the authority for its email.
  - ❓ Is deletion final at once, or after some days? What happens to published pages, and can the person download their pages first? Copies in Neon's history and snapshot stay for a while: we must say so.

## Phase 4: learn

- **HUB-20: Recall questions and spaced repetition**
- **HUB-21: Mistake log and mastery map**

## Phase 5: whiteboards, further

- **HUB-34: Build with Claude**: Claude returns a checked list of shapes, connections and groups; a layout library places them and our rules choose the style; the result is editable, with Keep or Discard; it never moves my shapes unless I ask
  - ❓ Which layout library?
- **HUB-31: Board event format and snapshots** (HIGH RISK)
- **HUB-32: Live rooms, cursors, view and edit access** (HIGH RISK)
  - ❓ Which service keeps live connections open, and what does it cost?
- **HUB-33: Voice recording and replay**
## Phase 6: connect

- **HUB-40: Projects, synced from GitHub**. **Needs design**
- **HUB-41: Reading: blogs through RSS**. **Needs design**
  - ❓ A blog address is typed by a person, and our server would open it. That goes against the rule for videos. Allow it with strict checks, or only from a fixed list of sites?
- **HUB-42: Ask my notes**: a read-only agent that chooses its own tools
- **HUB-43: Backlinks and graph**

Phases 2 to 6 get an HLD and full acceptance criteria when we reach them.

## Decisions waiting for Ansh

The ❓ lines above, and the 🟡 items in `docs/schema.md`, `docs/contracts/api.md`, `docs/design.md` and `docs/hld/`, each before the step that needs it.
