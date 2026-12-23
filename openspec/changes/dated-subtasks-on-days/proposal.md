---
status: deferred
---
## Why

A subtask can have its own date, but the planning boards place top-level tasks only (planning-boards
"Tasks on a day"). A subtask dated Friday is shown under its parent, on the parent's day or not at
all if the parent has no date, and never on Friday. A task that is made a subtask therefore leaves
its day.

This proposal records the idea; it is deferred and nothing in it is decided.

## What Changes

- A subtask with its own date, start date or deadline appears on its days in "My day", "My week",
  "My month", "Schedule" and the Today panel, as a top-level task does, in addition to its place
  under its parent.
- Its row there names its parent, so it can be told apart from a top-level task.

## Open questions

Ask the developer about the details before writing specs or code, among them:

- **Shown twice:** whether a subtask whose parent is on the same day appears only under the parent,
  or also on its own.
- **Counts and statistics:** whether such a subtask counts on its day. "Count top-level tasks in
  statistics" (`lat.md/decisions.md`) says subtasks are steps of their parent.
- **Day order and shelf:** whether a subtask on a day can be reordered by hand and shelved, which
  top-level tasks only can today.
- **Overdue subtasks:** whether open subtasks dated before today appear on today, as overdue
  top-level tasks do.
- **Other boards:** whether the matrix, "Unscheduled" and the quick filters of the list boards
  follow.
- **Dragging:** what dropping such a row on another day, list or task does to its parent.

## Impact

- `packages/plugin/src/grouping.ts` and the planning boards under `packages/plugin/src/view/boards/`,
  `TaskRow.svelte`
- Specs: planning-boards "Tasks on a day", task-rows "Row content", task-operations "Manual order
  within a day" and "Shelving tasks"
- `lat.md/data-model.md` "Top-level task"
