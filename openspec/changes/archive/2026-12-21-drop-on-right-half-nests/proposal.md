## Why

Drag and drop could only move subtasks between tasks. To turn a top-level task into a subtask of another
task, the user had to cut the line in the note or create the subtask anew. A drop on a task row's line
always reordered the task or moved it to a list or day.

## What Changes

- A top-level task dropped on the right half of another top-level task's line becomes that task's last
  subtask, with its own subtasks, note and attributes, also from another list. The task is outlined while
  the pointer is there, as for a dragged subtask. The left half keeps its current meaning.
- A dragged batch selection moves the same way. The move is undone in one step.
- A new selector "Drop on the right half of a task to make it a subtask" in "Customizations" ("On",
  "Desktop only", "Mobile only", "Off"; "On" by default) turns this on or off per device.

Drops among the shown subtasks of an expanded task, outside its line, are unchanged (see the deferred
change `drop-task-among-subtasks`).

## Impact

- `src/view/task/dragDrop.ts` (`nestsHere`, `nestUnder`, `subtaskDropTarget`, `taskDrag`, `dayReorderTarget`)
- `TaskStore.nestTasks` in `src/store.ts`
- `src/settings.ts`, `src/settings-view.ts`, `src/main.ts`, locales
- Specs: task-operations (new "Making a task a subtask by drag and drop", "Manual order of subtasks"),
  task-rows "Drop indicators", settings "Customizations"
