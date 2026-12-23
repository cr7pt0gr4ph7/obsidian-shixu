## Why

When a batch selection is dragged and dropped on the board, batch mode stays on and the same tasks
stay selected, so the selection can be dragged on (task-rows "Dragging a batch selection"). Dropping
it on the sidebar is the one exception: batch mode ends, though since `keep-batch-mode` nothing else but the user
leaving it ends batch mode. That was chosen because the moved tasks may then be on a list the current board doesn't show, leaving a
selection the user can't see.

Treating every drop the same is simpler to explain and lets the user move a selection through several lists in the
sidebar in a row.

## What Changes

- After a dragged batch selection is dropped on a list in the sidebar, batch mode stays on and the
  same tasks stay selected, as after a drop on the board.
- Requirement task-rows "Dragging a batch selection": the sentence on drops in the sidebar changes,
  and scenario "Drag the selection to a list in the sidebar" ends with batch mode still on.
- The same holds for drops on a tag and on "My day" in the sidebar.

## Decided questions

- **Hidden selected tasks:** they stay selected, but the batch bar does not count them until the board shows them again, as
  after a move with the task menu (task-rows "Batch selection per view").
- **Batch actions on hidden tasks:** actions change only the selected tasks the board shows.
- **Consistency with the menu:** "Move to list" in the menu of a selection keeps batch mode too (change `keep-batch-mode`).

## Impact

- The `fromSidebar` option of `dropGroupInList`, `dropTasks` and `dropOnDay` goes away.
- Requirements: [[openspec:task-rows#Dragging a batch selection]] and [[openspec:task-rows#Leaving batch mode]] (their new
  text is in the change `keep-batch-mode`), [[openspec:sidebar#Dropping tasks on tags and My day]].
- lat.md: [[task-lifecycle#Task lifecycle#Batch actions#Dragging a selection]], [[decisions#Only the user ends batch mode]].
