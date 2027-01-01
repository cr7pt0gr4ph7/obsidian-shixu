---
status: deferred
---
## Why

With `2026-12-19-goals-section` a goal's target counts completed linked tasks: "Read 12 books" works
when each book is a task. Goals measured in something else ("Run 300 km", "Save 5,000 €", "Weigh 75
kg") cannot be tracked that way. This change proposes the variant the user set aside for later: a
number the user updates by hand, next to the count from tasks.

**Status: deferred. Not scheduled for implementation.**

## What Changes

- A goal note can hold a current value, `current: 180`. A goal with a target and a current value
  shows "180 / 300 km" from the note instead of counting tasks.
- The goal card of such a goal gets `−` and `+` buttons, and the number can be clicked and typed.
  Each change is written to the goal note and can be undone.
- The "New goal" and "Edit goal" dialogs get "Count": "Completed tasks" (the default) or "By hand".
- Linked tasks of such a goal are still listed, with "N of M tasks" as a second line.
- Settings: the name of the current-value property under "Markdown fields".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `goals`: new requirements "Target counted by hand" and "Count choice in the goal dialog"; "Goal
  properties" gains the current-value property (stated in "Target counted by hand").
- `settings`: new requirement "Current value property name".

## Impact

- Users: nothing changes for existing goals; a goal counts by hand only once its note has a current
  value.
- Code: the goal index and figures module, `packages/plugin/src/view/boards/GoalBoard.svelte`, the goal dialog,
  `packages/shared/task-store/src/store.ts` (writing the property), `packages/plugin/src/settings/index.ts`, `packages/plugin/src/settings/view.ts`, both locale files.
- Depends on: `2026-12-19-goals-storage-and-linking` and `2026-12-19-goals-section`.
- lat.md sections touched: the goal sections added by the earlier changes, [[settings#Settings and language]].
- Decisions and constraints that bind the area: the decision "The target counts completed tasks" of
  `2026-12-19-goals-section`, which this change would supersede;
  [[decisions#Plain Markdown as the only data store]], [[decisions#Configurable field names]],
  [[decisions#List appearance in the frontmatter]], [[decisions#Undo by file snapshots]],
  [[constraints#Vault files change outside the plugin]].
- Requirements added: [[openspec:goals#Target counted by hand]],
  [[openspec:goals#Count choice in the goal dialog]], [[openspec:settings#Current value property name]].
