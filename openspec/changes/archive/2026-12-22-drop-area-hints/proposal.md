## Why

A drop on the right half of a top-level task's line makes the dragged task a subtask, but nothing said
so before the drop, and only the line counted: below an expanded task's line the right half did
nothing new. Dragged subtasks had no way to become top-level tasks by drag and drop.

## What Changes

- While a task is dragged over the line of a top-level task, two hints are shown over the line:
  "Insert as top-level task" over its left half and "Insert as sub-task" over its right half, the
  one under the pointer highlighted. They are shown only over the line (`.sx-task-line`).
- A task dropped anywhere on the right half of a top-level task row becomes its subtask: on its line
  the last subtask, among its shown subtasks at the marked place (change `drop-task-among-subtasks`).
- Dragged subtasks are split the same way: on the left half of a top-level task's line they become
  top-level tasks before that task (in its list on list boards and other boards; on a day card in
  their own list, rescheduled into the day's order). A batch selection asks first, as when it is
  dropped into a list.
- The setting "Drop on the right half of a task to make it a subtask" turns the split off, hints
  included; then the whole line keeps its former meaning.

## Impact

- `src/view/task/dragDrop.ts` (`dropHints`, `splitsRow`, `nestsHere`, `topLevelHere`, `liftBefore`),
  `src/view/task/TaskRow.svelte`, `src/view/host.svelte.ts`, `src/view/context.svelte.ts`,
  `src/styles/_tasks.scss`, locales
- `TaskStore.rescheduleIntoDay` and `TaskStore.batchRescheduleIntoDay` (`toTopLevel`) in `src/store.ts`
- Specs: task-operations "Making a task a subtask by drag and drop" and "Manual order of subtasks",
  task-rows "Dragging tasks" and the new "Drop area hints", settings "Customizations"
