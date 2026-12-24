## Why

A double-click on a task's title is meant to edit the title in its row, but its first click already opened the task
details over the row: the dialog of the Today panel, or the detail drawer of the Quiet Tasks view. The second click then
hit the dialog instead of the title.

## What Changes

- A click on a title waits 300 ms for a second click before it opens the details; a double-click only edits the title.
  Clicks on the rest of the row still open the details at once.
- A tap on a touchscreen always opens the details at once. A mouse connected to a phone can double-click.
- The new setting "Double-click a task's title to edit it" in "Customizations" ("On", "Desktop only", "Mobile only" or
  "Off"; "On" by default) turns editing by double-click, and with it the wait, off.

## Impact

- `src/view/task/TaskRow.svelte`, `src/view/task/titleClick.ts`, `src/settings/`, `src/main.ts`, locales
- Specs: task-rows "Row actions" and the new "Editing a title by double-click", settings "Customizations"
