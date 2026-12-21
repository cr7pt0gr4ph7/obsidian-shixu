---
status: deferred
---

> Recorded on 2026-12-21 from the fleshing out of feature idea 62 ("Swipe actions
> and a bottom bar on phones"). Not scheduled. The choices under "Open decisions" are undecided on
> purpose; decide them with a screenshot from a real phone before writing specs, design or tasks.

## Why

On phones, switching between sections means opening the sidebar drawer every time, and the menu
button and `+` sit at the top of the screen, out of the thumb's reach. Phone task apps put the main
sections and "new task" in a bar at the bottom.

History to keep in mind: before this repository's history the phone layout showed the sidebar as a
strip at the bottom of the view. It was replaced by the drawer because Obsidian Mobile's floating
toolbar covered it (see the comment "say goodbye to the bottom navigation bar being covered" in the
first commit's `styles.css`). A row of quick view pills at the top followed; no code in this
repository ever created it, and only its styles remain in `src/styles/unused/_mobile-tabs.scss`.
Why the pills went away is not recorded. Any new bar has to sit above Obsidian's own bar.

## What Changes

- At widths up to 760 pixels the view shows a bar at its bottom, above Obsidian's own bar and the
  safe area, with three sections, a central `+` and "More":

  ```
  │ ○ Buy milk                             │
  ├────────────────────────────────────────┤
  │ ☀ My day  ▤ All  (+)  🕒 Schedule  ☰ More │
  ├────────────────────────────────────────┤
  │          Obsidian's own bar            │
  ```

- Tapping a section shows it and marks it as active. While the shown section is not in the bar (a
  single list, a tag filter, another section), "More" is marked instead.
- `+` opens the "New task" dialog, as the header's `+` does.
- "More" opens the sidebar drawer.
- The three slots hold sections only. Settings → "Bottom bar" has an on/off toggle and three pickers
  over the sections; the defaults are "My day", "All" and "Schedule".
- The bar is hidden while the detail drawer is open (it is full screen on phones and has its own
  footer), while the on-screen keyboard is open, and while the view is less than about 480 pixels
  high (phones in landscape). In batch mode the batch bar takes its place. The open sidebar drawer
  and its backdrop cover it.
- Wider windows, including tablets in the wide layout, show no bar: the sidebar is visible there.
  A tablet or desktop window narrower than 760 pixels gets the bar with the rest of the phone layout.
- The bar has no animation of its own, so reduced motion needs no special case.

## Open decisions

### Bar or a floating `+`

The bar takes about 52 pixels for good, directly above Obsidian's own bar; two stacked bars may look
heavy, and this is the place where the earlier strip failed.

- **Bar with a toggle** (as above): sections and `+` under the thumb; can be turned off.
- **Floating `+` only**: a round `+` above Obsidian's bar; sections stay in the drawer. Much smaller,
  no stacked bars, but switching sections is as far away as today.

  ```
  │ ○ Call Ana                      (+)    │
  ├────────────────────────────────────────┤
  │          Obsidian's own bar            │
  ```

### What the phone header keeps

Only if there is a bar. The header is 48 pixels high and shows the menu button, the title, the search
button, `+` and `⋯`.

- **Drop the menu button and `+`**: `│ My day                 🔍  ⋯ │`. One way to open the drawer and
  one to add; the title gets the room. Users who know the menu button at the top left have to relearn.
- **Keep both**: `│ ☰ My day          🔍  +  ⋯ │`. Nothing to relearn; two ways to the same two actions,
  which [[decisions#Menu button for every context menu]] rejected for headers ("a second way to
  reach the same two actions, with nothing more behind it").
- **Drop only `+`**: `│ ☰ My day             🔍  ⋯ │`. The menu button stays where users know it; the
  bar's `+` is the only add button.

With the bar turned off in the settings, the header stays as it is today in every case.

### What `+` does once the inline add row exists

Open the "New task" dialog as today, or focus the inline add row of the shown section. Decide with
the inline add row's change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile`: new requirement "Bottom bar"; "Phone layout" changes if the header loses buttons.
- `settings`: "View preferences" gains the bar's toggle and pickers.

## Impact

- Requirements: adds `mobile#Bottom bar`; may modify [[openspec:mobile#Phone layout]] (header
  buttons); modifies [[openspec:settings#View preferences]]. Must keep
  [[openspec:mobile#Detail drawer on phones]] (footer above the mobile toolbar) and
  [[openspec:task-rows#Batch mode]] (the batch bar) working.
- lat.md: [[view#Phone layout]].
- Constraints and decisions: [[constraints#Touch devices and small screens]] (windows under 400
  pixels wide: five entries are 72 pixels each at 360); [[decisions#Menu button for every context menu]]
  (see "What the phone header keeps").
- Code: `src/view/header/Header.svelte`, `src/view/ShixuApp.svelte`, `src/view/sections.ts`, the
  settings tab, `src/styles/_toolbar.scss`. Boards already leave 96 pixels at their bottom on phones
  for Obsidian's bar; that padding has to grow by the bar's height.
- Verification: layout, entries, hiding rules and settings can be checked in Obsidian for Linux with a
  window under 760 pixels. How the bar sits above Obsidian's bar and the safe area, and what happens
  with the on-screen keyboard, can only be checked on a phone.
- Follow-up: `bottom-bar-lists-and-favorites` (lists and favorites in the slots).
