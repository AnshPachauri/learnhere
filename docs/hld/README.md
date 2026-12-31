# HLD

The source of truth for flows. Names follow `docs/schema.md` and `docs/contracts/api.md`.

✅ approved · 🟡 draft, needs Ansh's yes · ⬜ written when we reach it

| File | Component | Ticket | Status |
|---|---|---|---|
| `docs/hld/00-request-path.md` | What every request goes through | HUB-00B | 🟡 |
| `docs/hld/01-auth.md` | Login and roles | HUB-01 | 🟡 |
| `docs/hld/02-notes.md` | Notes, blocks, autosave | HUB-02 | 🟡 |
| Editor, versions, search, whiteboard, backup | | HUB-03 to 07 | ⬜ |
| `docs/hld/10-ai.md` | `runAI()`, the note pipeline, tasks and tools | HUB-10 | 🟡 |
| Live boards and replay | | HUB-31 to 33 | ⬜ |

## Stack

| Part | Choice | Status |
|---|---|---|
| App | Next.js, TypeScript | 🟡 |
| Database | Neon Postgres, Prisma | 🟡 |
| Validation | Zod | 🟡 |
| Tests | Vitest, Playwright for screens | 🟡 |
| Hosting | Vercel | 🟡 |
| Whiteboard | Excalidraw | 🟡 |
| Login, file storage, note editor | | ❓ |

## Layers

| Layer | Folder | Does |
|---|---|---|
| Pages and routes | `src/app` | HTTP in and out only |
| Components | `src/components` | Screens |
| Services | `src/server/services` | Rules and access checks |
| Repositories | `src/server/repositories` | The only code that uses Prisma |
| AI | `src/server/ai` | The only code that calls Claude |
| Shared | `src/shared` | Zod schemas, types, error codes |

## How to write one

1. A Mermaid flowchart for each flow, with the error responses in it
2. Rules, one line each
3. What happens on a repeat request, two at once, and a failure halfway
4. Open questions, marked ❓
