---
status: deferred
---
## Why

Subtasks can be nested to any depth: the list file reads and writes every level, and task rows show
every level. Rows grow their indentation only down to the fourth level, so deeper subtasks all look
alike, and on phones each level takes width from the title. The developer chose to have no limit for
now, and to record a limit as a possible later change.

This proposal records the idea; it is deferred and nothing in it is decided.

## What Changes

- The plugin creates at most three levels of subtasks below a top-level task (task, subtask,
  sub-subtask, sub-sub-subtask).
- An action that would put a task or one of its own subtasks below the third level is refused with a
  notice: indenting with the keyboard, the task menu, drag and drop, and pasting.
- Deeper levels written by hand in a list file are still read, shown, kept and written back as they
  are. They are never flattened.

## Open questions

Ask the developer about the details before writing specs or code, among them:

- **The limit:** three levels, another number, or a setting.
- **Pasting and importing:** whether indented lines deeper than the limit are refused, or added at
  the deepest allowed level.
- **Rows:** how subtasks deeper than the limit, written by hand, are indented and told apart.
- **Moving a task with subtasks:** whether the notice names the subtask that would end up too deep.

## Impact

- `packages/plugin/src/store.ts` (the moves that change a task's parent), `packages/plugin/src/view/task/dragDrop.ts`,
  `keyMove.ts`, `clipboard.ts`, `TaskRow.svelte`
- Specs: task-operations "Making a task a subtask by drag and drop" and "Dropping a task among
  subtasks", task-rows "Subtasks in rows", task-clipboard, and the requirements for changing a
  subtask's level once they exist
