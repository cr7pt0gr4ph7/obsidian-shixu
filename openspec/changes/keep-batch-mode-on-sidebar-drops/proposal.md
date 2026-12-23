---
status: deferred
---
## Why

When a batch selection is dragged and dropped on the board, batch mode stays on and the same tasks
stay selected, so the selection can be dragged on (task-rows "Dragging a batch selection"). Dropping
it on a list in the sidebar is the one exception: batch mode ends, as after a batch action. That was
chosen because the moved tasks may then be on a list the current board doesn't show, leaving a
selection the user can't see.

Treating every drop the same would be simpler to explain and would let the user move a selection
through several lists in the sidebar in a row. This proposal records that. It is open and nothing in
it is decided.

## What Changes

- After a dragged batch selection is dropped on a list in the sidebar, batch mode stays on and the
  same tasks stay selected, as after a drop on the board.
- Requirement task-rows "Dragging a batch selection": the sentence on drops in the sidebar changes,
  and scenario "Drag the selection to a list in the sidebar" ends with batch mode still on.
- The task menu and the batch bar are unchanged: their actions still end batch mode.

## Open questions

- **Hidden selected tasks:** after a drop on a list the board doesn't show (e.g. "My lists" showing
  only `Home`, tasks dropped on `Work`), the selection holds tasks that are not visible. Should the
  batch bar's "n selected" count them, should they be deselected, or should the board switch to the
  list they were dropped on?
- **Batch actions on hidden tasks:** a later batch action (e.g. "Delete") would also apply to
  selected tasks the user can no longer see. Is that acceptable, or should actions apply to the
  visible selected tasks only?
- **Consistency with the menu:** "Move to list" in the task menu of a selection does the same thing
  as a drop on a sidebar list but ends batch mode. Should it keep batch mode too?

## Impact

- `packages/plugin/src/view/rail/RailListItem.svelte` (`ondrop`, which calls `dropGroupInList` with
  `fromSidebar: true`) and `dropGroupInList` in `packages/plugin/src/view/task/dragDrop.ts`, where the
  `fromSidebar` option could go away.
- Tests: "ends batch mode after a drop on a list in the sidebar" in `packages/plugin/test/ui/task-rows.test.ts`.
- Requirements: [[openspec:task-rows#Dragging a batch selection]] (modified). Depending on the open
  questions, also [[openspec:task-rows#Batch mode]] and
  [[openspec:task-rows#Task menu of a batch selection]].
- lat.md: [[task-lifecycle#Task lifecycle#Batch actions#Dragging a selection]], which describes
  the sidebar exception. No decision or constraint section binds this area (no `motivated_by`,
  `constrains` or `contradicts` edges).
