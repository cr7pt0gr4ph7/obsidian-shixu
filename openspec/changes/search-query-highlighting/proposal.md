---
status: deferred
---
> **Deferred.** Recorded while the search query language (`search-query-language`) was designed, on
> 2026-12-19. Not scheduled; do not implement before the user picks it up.

## Why

With `search-query-language`, the search box holds queries with operators, quotes and parentheses
(`list:Work (is:important OR is:urgent) date:this-week`), shown as plain text. A mistyped operator
name or a missing parenthesis looks the same as a correct query until the results are wrong. Editors
of query languages, Obsidian's own search included, color the parts of a query so that it can be
checked at a glance.

## What Changes

- The text in the search box is colored by its parts while the user types: operator names, values,
  quoted phrases, regular expressions, `OR`, the `-` of an excluded term, and matching parentheses.
- A term that cannot be read (an unknown date, a broken regular expression, an operator Quiet Tasks does
  not support) is underlined in the box, at the place of the mistake.
- Typing, selecting, pasting, undo and the `×` button work as in a plain text field, and the box
  keeps its size and its place in the header, on phones too.
- Text typed with an input method editor is colored only once its composition is finished.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `main-view`: "Search" (the query's parts are colored, mistakes underlined in place).
- `mobile`: the search box of the single-row header.

## Dependencies

- Requires `search-query-language` (the parser must report the position of every term and mistake).
  It must be implemented and archived first.

## Impact

- Code: `packages/plugin/src/view/header/SearchBox.svelte` (a plain `<input>` cannot color its text: this needs a
  colored layer behind a transparent input, or an editable element), the query module that
  `search-query-language` adds, styles for the colors in both themes.
- Docs: [[lat.md/view#The Quiet Tasks view#Header]], [[lat.md/view#The Quiet Tasks view#Filters]],
  [[lat.md/view#The Quiet Tasks view#Phone layout]].
- Constraints that bind the area: [[lat.md/constraints#Constraints#Input method editors]] (the box
  must not disturb a running composition; this is the main risk of replacing the plain input) and
  [[lat.md/constraints#Constraints#Touch devices and small screens]].
- Requirements: [[openspec:main-view#Search]], [[openspec:main-view#Header search and toggles]],
  [[openspec:memos#Memo list]] (the same box searches memo names, where operators do not apply).
- Users' files: none.
