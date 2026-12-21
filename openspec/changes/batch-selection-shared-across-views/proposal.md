---
status: deferred
---
## Why

In batch mode each view keeps a selection of its own (see [[openspec:task-rows#Batch selection per view]]).
A task selected in "All" is not selected in "My day", even though both show it. A user who collects
tasks across several views, e.g. a few in "All" and a few more in "Matrix", has to finish the batch
action in each view separately. This proposal records the alternative that was weighed when the
per-view selection was specified. It is open and nothing in it is decided.

## What Changes

- **One selection for all views**: batch mode keeps a single selection. A task checked in one view
  is checked in every other view that shows it, and leaving batch mode clears it, as it does now.
- **Filtered by the current board**: the bar's "n selected" and the batch actions, from the bar or
  from the task menu of a selected row, still cover only the selected tasks that are rows of the
  current board's cards (collapsed cards and collapsed completed groups included) and their selected
  subtasks. Selected tasks that the current view doesn't show stay selected but don't take part, as
  with hidden tasks today.
- **Selection count chips** stay as they are: they count the shown selected tasks of a card or of a
  task's subtasks.

## Open questions

- Should the bar also mention the selected tasks the current view doesn't show (e.g. "2 selected,
  3 in other views"), so that nothing selected is forgotten?
- Should the Shift+click anchor stay per view, given that a range is taken from the rows on the board?
- Is a selection that follows the user across views surprising when a batch action ends batch mode
  and drops the selected tasks of other views without changing them?

## Impact

- `openspec/specs/task-rows/spec.md`: "Batch selection per view" would become a shared selection.
- `src/view/context.svelte.ts`: one selection instead of one per view key.
