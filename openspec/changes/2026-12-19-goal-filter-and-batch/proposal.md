## Why

Goal chips show which goal a task serves, but the user cannot yet ask the boards "what is planned
this week for Ship v2?", link several tasks at once, or set a subtask's goal without editing the
file. Builds on `2026-12-19-goals-storage-and-linking` and `2026-12-19-goals-section`.

## What Changes

- Clicking a goal chip filters all task boards to that goal, like a tag chip: Shift adds, Ctrl (Cmd)
  excludes, and the filter bar shows a `◎ Ship v2 ×` pill.
- The count on a goal card ("14 of 22 tasks") opens "All" filtered to the goal.
- A new task started while a goal filter is active gets that goal.
- The task menu gets a "Goals" submenu, also for subtasks.
- Batch mode gets "Goal": link all selected tasks to a goal in one undo step.
- The sidebar entry "Goals" shows the number of active goals.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `main-view`: new requirements "Goal filter" and "Goal filter presets new tasks".
- `goals`: new requirement "Open a goal's tasks".
- `task-rows`: new requirement "Goals in the task menu".
- `task-operations`: new requirement "Batch goal action".
- `sidebar`: "Section counts" gains the count of "Goals".

## Impact

- Users: a click on a goal chip now filters (in the first change it does nothing); the goal note is
  opened from the drawer pill or the goal card.
- Code: `src/view/filters.ts`, `src/view/context.svelte.ts`, `src/view/header/FilterBar.svelte`,
  `src/view/header/BatchBar.svelte`, `src/view/task/TaskRow.svelte`, `src/view/task/row.ts`,
  `src/view/rail/rail.ts`, `src/view/boards/GoalBoard.svelte`, `src/store.ts`, both locale files.
- lat.md sections touched: [[view#Task row]], [[view#Section]],
  [[task-lifecycle#Creating a task#Context defaults]], [[task-lifecycle#Editing a task]].
- Decisions and constraints that bind the area: [[decisions#One view with sections]] (filters are
  shared by all boards), [[decisions#Count top-level tasks in statistics]],
  [[decisions#Undo by file snapshots]], [[decisions#Menu button for every context menu]],
  [[decisions#Cheap setup per task row]], [[constraints#Touch devices and small screens]].
- Requirements added: [[openspec:main-view#Goal filter]],
  [[openspec:main-view#Goal filter presets new tasks]], [[openspec:goals#Open a goal's tasks]],
  [[openspec:task-rows#Goals in the task menu]], [[openspec:task-operations#Batch goal action]].
  Modified: [[openspec:sidebar#Section counts]].
