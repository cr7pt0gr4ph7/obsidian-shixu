## Why

Batch mode can complete, move and reschedule tasks, but setting a deadline, a tag or an estimate on ten
tasks still means opening ten details. The menu of the selection has more actions than the batch bar,
and only a right-click opens it. Making a task a subtask needs the mouse.

## What Changes

- **Details of several tasks.** "Edit details" in the batch bar and in the menu of the selection opens
  a dialog with the fields of the task details for all selected tasks. Fields the tasks differ in read
  "Mixed" and stay as they are unless changed; tags, goals, blockers and people are added to or
  removed from every task without touching the others. "Apply" makes all changes in one undo step.

  ```
  Tags  [#work ×]  ( #family 1/3 + × )  + tag
  ```

- **`⋯` in the batch bar** opens the menu of the selection.
- **Alt+→ and Alt+←** make the selected task a subtask of the task above it, and a subtask a top-level
  task again, also for a batch selection and as the commands "Indent selected task" and "Unindent
  selected task". Tab keeps moving the focus.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-operations`: new requirements "Batch bar menu", "Editing several tasks at once", "Indenting tasks
  with the keyboard" and "Unindenting subtasks with the keyboard"; "Batch actions" gains "Edit details".
- `task-detail`: new requirements "Batch details dialog", "Mixed fields in the batch details", "Tags,
  goals, blockers and people of several tasks" and "Applying the batch details".
- `task-rows`: "Task menu of a batch selection" gains "Edit details".
- `commands`, `main-view`: the new commands and keys.

## Impact

- Decisions: [[decisions#Batch details apply at once]], [[decisions#Alt with the arrow keys indents]].
- Code: `src/batchEdit.ts`, `src/store.ts` (`batchEdit`), `src/view/modals/BatchDetail.svelte`,
  `src/view/task/BatchField.svelte`, `src/view/task/BatchSet.svelte`, `src/view/task/keyIndent.ts`,
  `src/view/header/BatchBar.svelte`, `src/view/task/row.ts`, `src/commands.ts`, translations.
