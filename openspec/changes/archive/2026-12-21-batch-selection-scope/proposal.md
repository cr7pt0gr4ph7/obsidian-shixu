## Why

In batch mode each view keeps a selection of its own (see [[openspec:task-rows#Batch selection per view]]).
A task selected in "All" is not selected in "My day", even though both show it. A user who collects
tasks across several views, e.g. a few in "All" and a few more in "Matrix", has to finish the batch
action in each view separately.

## What Changes

- A new selector "Batch selection" in "Customizations" chooses between "Per view" (the default, as
  before) and "All views". Changing it clears the selection; batch mode stays on.
- **All views**: batch mode keeps one selection for all views. A task checked in one view is checked
  in every other view that shows it, and leaving batch mode clears it.
- In that scope the bar's count and the batch actions (bar, task menu of a selection, dragging) cover
  every selected task, also those the current board doesn't show.
- In that scope the header shows "N tasks selected" next to the batch button while a task is selected.
- Card and row chips stay as they are.

A control for the scope in the view itself is left to the deferred change
`batch-selection-scope-control`.

## Impact

- `openspec/specs/task-rows/spec.md`: new requirement "Global batch selection"; "Batch selection per
  view" applies to the "Per view" scope.
- `openspec/specs/settings/spec.md`: "Customizations" gains "Batch selection".
- `src/view/context.svelte.ts`, `src/view/task/batchSelect.ts`, `src/view/header/Header.svelte`.
