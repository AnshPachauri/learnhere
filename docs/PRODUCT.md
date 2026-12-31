# Product

## Problem

Writing good notes from videos and lectures takes too long, and notes, projects, diagrams and blogs end up in different tools.

## Core loop

**Capture → understand → revise → teach.** A feature that does not help one of these waits.

## People ✅

| Role | Can do |
|---|---|
| Admin (Ansh) | Everything, including anything that calls Claude. No storage or request limits |
| User | Their own pages, images, whiteboards and imports, inside the limits below. Never triggers a Claude call |
| Visitor, signed out | Read published pages |

- ADMIN comes only from the add-admin command.
- A user sees every Claude feature with a lock and "You are not the admin". The server refuses it too.

### Signing up ✅

For now only emails already in `users` can log in. There is no setting to change that.

Later, in HUB-08B, anyone with a verified Google account may sign up, behind a server setting that is **off by default**. A new person is always USER. It is built only after the limits (HUB-08) and account deletion.

Only the admin publishes at first.

## Limits ✅

Built in HUB-08, before anyone else can sign up. The size of a page and of an image is limited from the first day.

| | USER | ADMIN |
|---|---|---|
| Pages | 100 | no limit |
| Whiteboards | 10 | no limit |
| Text and drawings, with old versions | 10 MB | no limit |
| Images, together | 20 MB | no limit |
| Requests | 60 a minute, and a daily limit ❓ | no limit |
| One image | 2 MB | 4 MB |
| One page | 200 KB | 200 KB |

The whole app has at most 25 accounts. At a limit, reading and deleting still work. Nothing is ever deleted automatically. A deleted page counts until its owner presses "Delete for good".

## Principles

1. Learning first.
2. A wrong note is worse than no note: AI content shows its source.
3. The first draft is never the final note. Refining is part of the product.
4. Nothing from Claude is saved without Keep or Save.
5. Ansh's data can always leave: Markdown export and backup.

How it looks and behaves: `docs/design.md`.

## Not building

Social feeds, comments, streaks, badges, a mobile app, our own video calling, folders, Notion-style databases, or multi-user editing of notes. Whiteboards are the one place with live collaboration.
