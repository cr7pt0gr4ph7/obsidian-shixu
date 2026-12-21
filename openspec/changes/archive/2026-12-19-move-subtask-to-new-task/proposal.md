## Why

A subtask sometimes turns out to be a task of its own. Today the only way to make it one is the
drawer's list selector or "Move to list", which put it at the end of a list and lose the context of
its parent (dates, priority, tags). Splitting it off right below its task, with the parent's
attributes, keeps it where the user was looking.

## What Changes

- Subtask menus get "Move to new task", directly below "Postpone one week".
- It moves the subtask into a new top-level task, inserted right below the top-level task it belongs
  to. The new task copies the parent's attributes; the subtask becomes its only subtask.
- The new task's row shows an empty title field with the parent's title as placeholder, like the
  inline "Add task" field. Typed text becomes the title, otherwise the parent's title is kept.
- Enter or leaving the field keeps the new task. Escape cancels the whole operation: the subtask goes
  back to its parent and position, and the new task is removed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-rows`: "Task menu" offers "Move to new task" for subtasks; the new requirement "Moving a
  subtask to a new task" describes the title field and its keys.
- `task-operations`: the new requirement "Moving a subtask to a new task" describes the data change,
  its cancellation and undo.

## Impact

- Code: `src/store.ts` (`moveToNewTask`, `cancelMoveToNewTask`, `endMoveToNewTask`),
  `src/view/context.svelte.ts` (`newTaskDraft`, `moveToNewTask`, `finishNewTaskDraft`),
  `src/view/task/row.ts` (menu item), `src/view/task/TaskRow.svelte` (title field), locales.
- Tests: `test/store.test.ts`, `test/view/TaskRow.test.ts`.
