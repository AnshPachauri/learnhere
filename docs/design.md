# Design rules

✅ decided · 🟡 proposed, needs Ansh's yes · ❓ open question

Ansh designs the screens. No styled screen is built before its design files are here.

## Look ✅

Calm and clean, like Notion. Dark by default; light also exists.

| Use | Dark | Light |
|---|---|---|
| Background | `#1c1c1c` | `#ffffff` |
| Side | `#232322` | `#f7f7f5` |
| Raised | `#2a2a29` | `#f1f1ee` |
| Line | `#363634` | `#e3e2de` |
| Text | `#ebe9e4` | `#2b2a27` |
| Soft text | `#aba8a1` | `#696761` |

- **Accent:** amber `#e3a83f` with dark text `#1c1c1c`. Only for Claude buttons, progress and the current step.
- **Main buttons** use the text colour.
- **Font:** Hanken Grotesk. A handwriting font only on whiteboards.
- **Corners:** 6px for controls, 10px for panels.
- Lines instead of shadows. No gradients, emoji or all-caps labels.

## Words ✅

- Buttons say what happens: "Publish", "Import 3 notes".
- Nothing from Claude is saved without Keep or Save.
- A user sees a Claude feature with a lock and "You are not the admin".

## For everyone ✅

Every screen works by keyboard with visible focus, has readable contrast, works on phones and respects reduced motion.

## Contrast, calculated from the colours above

The usual minimum (WCAG AA) is 4.5 for normal text, and 3 for icons and the edges of controls.

| Pair | Dark | Light |
|---|---|---|
| Text, on any of the three backgrounds | 11.8 or more | 12.6 or more |
| Soft text, on any of the three backgrounds | 6.0 or more | 5.0 or more |
| Dark text on amber | 8.0 | 8.0 |
| Amber on the background | 8.0 | **2.1** |
| Line on the background | **1.4** | **1.3** |

- 🟡 Amber is too faint on light to be the only sign. Progress and the current step also need text, or a shape in the text colour.
- 🟡 The line colour is fine between areas, but too faint to be the only edge of an input. Inputs also need the raised background and a label. Focus is shown in the text colour.

## Not designed yet

| Screen | Ticket |
|---|---|
| Search | HUB-05 |
| Published page | HUB-04B |
| Spending, limits | HUB-10B, HUB-08 |
| Projects | HUB-40 |
| Reading | HUB-41 |
| Phone screens | HUB-07C |

Open questions about the look are in `docs/TICKETS.md`, under HUB-01.
