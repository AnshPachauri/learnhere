# 02: Notes, blocks and autosave 🟡

## Saving a draft

```mermaid
flowchart TB
    edit[/"I stop typing"/] -->|"revision 7, blocks"| api["PUT /api/notes/:id/draft"]
    api --> mine{"live note of mine?"}
    mine -->|"no"| e404[\"404 NOTE_NOT_FOUND"\]
    mine -->|"yes"| cas{"saved revision still 7?"}
    cas -->|"yes"| save[("Save as revision 8")]
    save --> ok[\"200 revision 8"\]
    cas -->|"no"| conflict[\"409 DRAFT_CONFLICT + saved draft"\]
    conflict --> choose["Screen shows both. I choose"]
```

## Rules

- The revision check and the save are one database statement. Checking first and saving after would let two tabs both pass.
- A conflict never throws text away. The unsaved copy stays in the browser until I choose.
- Blocks are checked by type. One bad block refuses the save and names the block.
- "Saved" appears only after the server confirms.
- A note's order is the order of its block list.

## Repeats and failures

- The answer to a save is lost and the browser retries: the same content on the next revision counts as saved, not as a conflict.
- Offline: keep the text in the browser, show "not saved", retry when back.
- Two saves from one tab: the second waits for the first.

## Open questions ❓

1. Image storage, note limits and how long deleted notes stay: see `docs/schema.md`.
