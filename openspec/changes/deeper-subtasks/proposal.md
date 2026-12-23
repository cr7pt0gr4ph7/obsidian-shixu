---
status: deferred
---
## Why

Drag and drop makes a task a subtask of a top-level task only. A subtask row's line is not split: a
task dropped on it is placed before or after that subtask, never under it, so subtasks of subtasks
can only be written in the list file by hand.

This proposal records the idea; it is deferred and nothing in it is decided.

## What Changes

- Split the line of a subtask row like that of a top-level task, so that a task dropped on its right
  half becomes a subtask of that subtask (one level deeper).
- Show drop area hints over such a line too, as over a top-level task's line (task-rows "Drop area
  hints").

## Open questions

Ask the developer about the details before writing specs or code, among them:

- **Hint labels and halves:** which hints a subtask's line shows (e.g. "Insert as sub-task" next to
  placing the task before or after that subtask), and how its line is split, since its upper and lower
  halves already mean "before" and "after".
- **Depth:** whether there is a deepest level, and how deeper subtasks are indented and shown.
- **The subtask area of an expanded subtask:** whether its right half nests as a top-level task's does.

## Impact

- `packages/plugin/src/view/task/dragDrop.ts` (`splitsRow`, `dropHints`, `subtaskDropTarget`), `TaskRow.svelte`
- Specs: task-operations "Making a task a subtask by drag and drop", task-rows "Drop area hints"
