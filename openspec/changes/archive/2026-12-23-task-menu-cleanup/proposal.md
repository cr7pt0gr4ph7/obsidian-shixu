## Why

The task menu had grown to 18 entries. Several of them repeat what has its own place: keys, dragging or a row of the
detail drawer.

## What Changes

- The menu of a task no longer offers "Goals", "Move up", "Move down", "Cut", "Copy", "Paste", "Blocked by…" and
  "Waiting for…", on all devices. "Follow up" and "Answer received" of a waiting task stay.
- The dialogs that "Blocked by…" and "Waiting for…" opened are gone; blockers and people are added in the detail drawer.
- The empty "Waiting for" board names the detail drawer instead of the menu.
- The menu of a batch selection is unchanged and keeps "Cut" and "Copy".
- Not included: a way to move tasks by touch. Until it exists, phones and tablets reorder tasks only with the commands
  "Move selected task up" and "Move selected task down".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-rows`: "Task menu", "Task menu of a batch selection"; "Goals in the task menu" is removed.
- `task-clipboard`: "Paste target", "Clipboard controls", "Clipboard failures".
- `task-operations`: "Moving tasks with the keyboard".
- `commands`: "Clipboard and keyboard move commands".
- `task-dependencies`: "Choosing blockers".
- `waiting-for`: "Marking a task as waiting", "Waiting for board", "Dragging in Waiting for".

## Impact

- lat.md: [[decisions#Task menu without a second way to do things]],
  [[constraints#Touch devices and small screens]], [[task-lifecycle#Blockers and waiting]].
- Files: no change to the file format.
