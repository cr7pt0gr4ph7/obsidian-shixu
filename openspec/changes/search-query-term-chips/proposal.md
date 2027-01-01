---
status: deferred
---
> **Deferred.** Recorded while the search query language (`search-query-language`) was designed, on
> 2026-12-19. Not scheduled; do not implement before the user picks it up.

## Why

With `search-query-language`, the search box understands a query such as
`invoice -tag:#billing status:open`. The filter bar still shows it as one "Search: …" pill, and only
on boards without their own filter bar. The user cannot see how the query was read, and has to edit
the text to drop one condition, which is slow on a phone. Tag and list filters set by clicking
already have one removable pill each; a typed query has nothing like it.

## What Changes

- Every top-level term of the typed query is shown as its own removable chip in the filter bar, in
  place of the single query pill: `invoice`, `-tag:#billing`, `status:open`. A group in parentheses
  or joined by `OR` is one chip.
- The chips are shown on every task board, the list boards and the matrix included, after the
  board's own filters and the tag and list filter pills.
- Clicking a chip removes that term from the text in the search box and leaves the rest as typed.
- A chip's tooltip says the term in words ("Date before today", "Not tagged #billing"); the chip of
  a term that cannot be read is marked as an error and shows the reason.
- The typed query and the filter controls stay separate, as `search-query-language` decided: the
  chips show the query's terms, the pills the clicked filters, and removing one never changes the
  other.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `main-view`: "Search" (the query pill becomes one chip per term, on every task board) and "Filter
  pills" (the order of chips and pills, the tooltip of a chip). "Removing all filters" keeps its
  behavior.
- `list-boards`: "Quick filters" and "Tag pills" (the chips follow them in the filter bar).
- `matrix-board`: "Matrix filters" (the chips follow them).
- `mobile`: the filter bar with many chips on a narrow screen.

## Dependencies

- Requires `search-query-language` (the parser, and a way to write a query's terms back as text). It
  must be implemented and archived first.

## Impact

- Code: `packages/plugin/src/view/header/FilterBar.svelte`, `packages/plugin/src/view/filters.ts`, the query module that
  `search-query-language` adds, texts in `packages/shared/i18n/src/locales/en.json` / `packages/shared/i18n/src/locales/zh.json`.
- Docs: [[lat.md/view#The Quiet Tasks view#Filters]], [[lat.md/view#The Quiet Tasks view#Header]],
  [[lat.md/view#The Quiet Tasks view#Phone layout]].
- Constraints that bind the area: [[lat.md/constraints#Constraints#Touch devices and small screens]]
  (a chip must be removable without hover).
- Requirements: [[openspec:main-view#Search]], [[openspec:main-view#Filter pills]],
  [[openspec:main-view#Removing all filters]], [[openspec:main-view#Filter bar overlay]],
  [[openspec:list-boards#Quick filters]], [[openspec:list-boards#Tag pills]],
  [[openspec:matrix-board#Matrix filters]].
- Users' files: none.
