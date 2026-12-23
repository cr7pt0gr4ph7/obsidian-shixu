## Why

Batch mode ended after almost every action: applying the details of several tasks, "Tomorrow", "Move to", "Cut". Whoever wanted to do
two things with the same tasks had to turn batch mode on and select them again. Keys pressed in the details dialog could end it too: after a click
on an empty place in the dialog, Ctrl+X cut the tasks on the board behind it, and W opened "What now?" there.

## What Changes

- Batch mode and the selection stay until the user leaves them with the "Batch" button, the menu, the command or Escape. Batch
  actions, the batch details, cut, copy, paste, switching the layout and a task opened by a script keep them. Deleted tasks drop out.
- In batch mode a paste goes after the row clicked last, since a click ticks a row there instead of selecting it.
- While a dialog is open, keys act only in the dialog.

Not part of this change: a selection dropped on the sidebar still ends batch mode. That is the deferred change
`keep-batch-mode-on-sidebar-drops`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-rows`: new requirement "Leaving batch mode"; "Task menu of a batch selection", "Dragging a batch selection" change.
- `task-operations`: "Batch actions", "Batch bar menu", "Editing several tasks at once" change.
- `task-clipboard`: "Copying tasks", "Cutting tasks", "Pasting copied tasks", "Paste target", "Clipboard controls" change.
- `task-detail`: "Opening and closing", "Applying the batch details" change.
- `commands`: "Task commands in batch mode", "Clipboard and keyboard move commands" change.
- `planning-boards`: "Planning board layouts" changes.
- `main-view`: "Escape key" changes.

## Impact

`view/task/batchSelect.ts`, `view/task/clipboard.ts`, `view/header/BatchBar.svelte`, `view/header/actions.ts`, `view/menuWatch.ts`, `view/view.ts`.
