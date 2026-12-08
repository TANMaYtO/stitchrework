# Stitch workroom (redesign test, local only)

A from-scratch redesign of the Stitch operations app, built as a test. It is not the live
product and it talks to nothing: every number, name and phone number on screen is either
copied from the audit of the live app or invented for the demo (see "Data" below).

Design reasoning lives next to it in `../design/` (direction, system, screens, states and copy).
The audit of the live app lives in `../ui-audit/`.

## Run it

From `E:\STITCH`:

```powershell
python -m http.server 4179 --directory workroom
```

Then open http://localhost:4179/. Or use the `stitch-workroom` entry in `.claude/launch.json`.
There is no build step for the app. Plain ES modules and CSS, no bundler.

If you change `tokens/*.json`, rebuild the CSS layer:

```powershell
node scripts/build_tokens.mjs --in workroom/tokens --out workroom/css/tokens.css
```

If you change the page template, regenerate the 14 HTML files with `python workroom/build_pages.py`.

## Screens

| Page | File | Notes |
|---|---|---|
| Home | `index.html` | What needs you today |
| Leads | `leads.html` | List and board, record drawer (`?lead=LD-1079`) |
| Add a lead | `lead-new.html` | Form with live preview, duplicate phone check |
| Gaps | `gaps.html` | By lead or by field, fill in place |
| Orders | `orders.html` | Board and table, order drawer |
| Products | `products.html` | List, add and edit dialog, duplicate SKU check |
| Chats | `chats.html` | Conversations, AI suggestions, upload an export |
| Dispatches | `dispatches.html` | Week tape and shipments |
| E-mails | `mail.html` | Outbound mail log |
| Live feed | `live.html` | Message funnel and pipeline health |
| Settings | `settings.html?tab=brands\|teams\|people` | Stages, field requirements, teams, people |
| Login | `login.html` | Visual only, no authentication |
| Not found | `404.html` | |
| Design system | `system.html` | Tokens and components drawn from the real CSS |

Design-test controls (not product): the "State" chip at the bottom right, or `?state=` with
`normal | empty | loading | error | offline`, on any page. Theme toggle is in the top bar and is
remembered in `localStorage` as `stitch-theme`.

## Data

Real, taken from the audit of the live app: the counts (141 leads, 737 gaps, funnel 4179 in and
4178 through), the stage names, the field schema (which fields exist, their types, which stage
they belong to, which are gates) and the screen structure.

Invented for the demo: customer names, phone numbers, the dated events (the app's "today" is
fixed to Monday 7 Dec 2026 in `js/data.js` so lateness is stable), orders, AWB numbers, products,
chat transcripts and AI suggestions. Nothing here is a real customer.

Changes made in the UI (fills, moves, saves) live in memory for the page and are lost on reload.

## Quality gates and what they showed

Run from `E:\STITCH`:

| Gate | Command | Last result |
|---|---|---|
| Undefined CSS variables | `python workroom/check_vars.py` | 230 defined, 1599 uses, none undefined |
| Hardcoded values | `python scripts/lint_hardcodes.py workroom/js workroom/css/base.css workroom/css/shell.css workroom/css/components.css workroom/css/pages.css workroom/css/pages-data.css workroom/css/pages-ops.css` | none |
| Emoji and dashes | `python scripts/check_no_emoji.py workroom design` | none |
| Native select | `python scripts/lint_native_select.py workroom` | none |
| Contrast and overflow sweep | open `tools/sweep.html`, wait for "Finished 50 pages", read `window.__report` | 50 variants, 8,786 text nodes (4,393 per theme), 0 contrast failures, 0 overflow at 280/320/600/960/1440 and on a fresh 320 load, 0 drawer overflow, 0 errors |

`lint_hardcodes.py` reports 4 values inside the generated `css/tokens.css` (the 2, 6, 10 and 14px
half-step spacing definitions). That file is where those values are defined, so they are expected.

The sweep (dev tool, `tools/`) loads every page in an iframe, both themes, with transitions off,
and checks every text node for WCAG AA contrast (opacity and alpha aware) and every page for
horizontal overflow at 280, 320, 600, 960 and 1440 px, plus a fresh load at 320 px and drawer
overflow. The result above is from a run made after the last edits to the code.

Behaviour checked by hand with real keystrokes and clicks: record drawer open, focus and close;
fill a field and press Enter (once, one saved row, counts update, focus moves on, Undo);
notifications popover; listbox keyboard; duplicate and malformed phone on Add a lead; Gaps fill in
place; duplicate SKU and missing price on Products; upload with no file on Chats; removing a stage
that holds leads on Settings; moving a field between stages and saving; dark mode persisting across
pages; the five states on several pages.

## Not verified

- The kit's own render gates (`measure_render`, `verify_states`, `axe_audit`, `verify_responsive`,
  `verify_interactive`, `slop_tells`, `taste_audit`) need Playwright and were skipped, not passed.
  The sweep above is a stand-in for contrast and overflow only.
- Hover, pressed and keyboard focus rings were checked on a sample of controls, not on every one.
- No screen reader pass. Names, roles and states are set in markup and spoken labels were read back
  from the DOM, which is not the same thing.
- Real fonts are loaded from `assets/fonts` (Hanken Grotesk, Cormorant Garamond, JetBrains Mono,
  all SIL OFL). Thai and other scripts were not tested.
- Widths between the five tested sizes and landscape phones were not tested.
