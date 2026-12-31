# 02: Pages 🟡

The behaviour is decided ✅. How we build it is a proposal 🟡, except where marked. A page is a row in `notes`.

## The tree (HUB-02)

A page can hold other pages. There are no folders. The Notes tab shows the tree and a list of all pages.

```mermaid
flowchart TB
    move[/"POST /api/notes/:id/move"/] --> lock["Wait for my other tree changes to finish"]
    lock --> mine{"page, new parent and neighbour are live and mine?"}
    mine -->|"no"| e404[\"404 NOTE_NOT_FOUND"\]
    mine -->|"yes"| loop{"new parent is the page itself or inside it?"}
    loop -->|"yes"| e409[\"409 MOVE_INSIDE_ITSELF"\]
    loop -->|"no"| save[("Save parent and position")]
    save --> ok[\"200 page"\]
```

```mermaid
flowchart TB
    del[/"DELETE /api/notes/:id"/] --> lock["Wait for my other tree changes to finish"]
    lock --> mine{"page of mine?"}
    mine -->|"no"| e404[\"404 NOTE_NOT_FOUND"\]
    mine -->|"yes, already deleted"| ok[\"204"\]
    mine -->|"yes, live"| mark[("Mark it and every live page inside, with one deletionId")]
    mark --> ok
    undo[/"POST /api/notes/:id/undelete"/] --> back[("Restore every page with that deletionId")]
    back --> parent{"its parent is live?"}
    parent -->|"yes"| place[\"200, back in its place"\]
    parent -->|"no"| top[\"200, at the top level"\]
```

- Create, move, reorder, delete and undo of one owner run one after another, behind one lock per owner. Without it, moving A into B and B into A at the same moment would both pass the check and make a loop.
- The database refuses a child whose owner differs from its parent's ✅.
- Undo restores the pages that were deleted together, not those deleted earlier on their own.
- Deleted pages stay until the person presses "Delete for good", which comes with HUB-08. Nothing is deleted automatically ✅.

## Writing (HUB-02B, HUB-03)

I write directly on the page, with a "/" menu ✅. The editor is a maintained library ❓. Block types: `docs/schema.md`.

```mermaid
flowchart TB
    edit[/"I stop typing"/] -->|"revision 7, blocks"| api["PUT /api/notes/:id/draft"]
    api --> mine{"live page of mine?"}
    mine -->|"no"| e404[\"404 NOTE_NOT_FOUND"\]
    mine -->|"yes"| size{"at most 200 KB, and every block valid?"}
    size -->|"too large"| e413[\"413 PAGE_TOO_LARGE"\]
    size -->|"bad block"| e400[\"400 VALIDATION_ERROR, naming the block"\]
    size -->|"yes"| cas{"saved revision still 7?"}
    cas -->|"yes"| save[("Save as revision 8")]
    save --> ok[\"200 revision 8"\]
    cas -->|"no"| conflict[\"409 DRAFT_CONFLICT + saved draft"\]
    conflict --> choose["Screen shows both. I choose"]
```

- The revision check and the save are one database statement. Checking first and saving after would let two tabs both pass.
- A conflict or a refused save never throws text away. The unsaved copy stays in the browser until I choose.
- "Saved" appears only after the server confirms.
- A page's order is the order of its block list.
- The server checks the content itself. It does not trust the editor in the browser.

## Images ✅ (HUB-03C)

- Drop, paste or choose. PNG, JPEG or WebP, with a caption and alt text. At most 2 MB for USER and 4 MB for ADMIN.
- The browser sends the file itself to our API, never as base64 text, which would not fit in one request.
- Hidden data, such as the place a photo was taken, is removed before the image is stored.
- The server reads the file's first bytes to find its real type. The name and the type sent by the browser prove nothing.
- An image on a private page is private too: every view checks the owner. Only an image in the published version is public, until the page is unpublished.
- An image from another site is never loaded, neither by the server nor by the reader's browser 🟡. It is shown as a link.

## Publishing ✅ (HUB-04B)

- Only the admin publishes at first.
- Publishing a page never publishes the pages inside it.
- A reader sees the title and blocks of the published version. A link to a private page shows neither its title nor its address, because a title can be private too.

## Import ✅ (HUB-09, HUB-09B)

```mermaid
flowchart TB
    files[/"I choose .md, .txt or a Notion .zip"/] --> safe{"within the limits, and no path leaves the folder?"}
    safe -->|"no"| stop[\"Refused, with the reason"\]
    safe -->|"yes"| list["Show the list. Nothing is saved yet"]
    list --> press[/"Import 3 notes"/]
    press --> room{"room for all of them? (from HUB-08 on)"}
    room -->|"no"| limit[\"409 LIMIT_REACHED. Nothing is saved"\]
    room -->|"yes"| save[("Save all, or nothing")]
    save --> done[\"They are inside this page, or inside Imported"\]
```

- For everyone. It never calls Claude.
- A Notion `.zip` is unpacked in the browser. The server trusts none of it and checks every page again.
- Files are hostile until checked. File size, unpacked size and file count are limited while unpacking, because the sizes written inside a zip can lie.
- HTML and scripts are never run.
- A file with the same path and content as an earlier import is skipped, also when its page was edited since. So importing twice makes no copies and overwrites nothing.
- Notion databases, which arrive as `.csv`, are listed as "not imported".
- A note over 200 KB is marked in the list and cannot be chosen.

## Repeats and failures

- The answer to a save is lost and the browser retries: the same content on the next revision counts as saved, not as a conflict.
- Offline: keep the text in the browser, show "not saved", retry when back.
- Two saves from one tab: the second waits for the first.
- Deleting twice, or undoing twice, changes nothing the second time.
- A page created inside a parent that is being deleted: the lock decides the order. It is either deleted too, or refused with 404.

## Open questions ❓

They are listed under the ticket that needs them, in `docs/TICKETS.md`.
