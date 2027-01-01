## Why

"Schedule" has one row per hour, and everything in a row looks the same size. A task estimated at two hours and a
five-minute call look alike, a meeting from 09:00 to 11:00 sits in the 09:00 row only, and the 10:00 row looks free
although it is not. The user cannot see at a glance how full the day is, which hours are really open, or where two
things overlap. Dropping a task always sets the full hour, so 09:15 or 14:45 can only be typed in the drawer.

Tasks already have a length: `[estimate::…]`, which "Fit my day" counts as busy from a task's time. The board just
does not show it.

## What Changes

- **Blocks layout of "Schedule"** (the new default): a timed task is a block that starts at its time and is as tall as
  its estimate, as in a calendar app. A task without an estimate gets the "Default task length in minutes" and a faded
  lower edge. The current hourly rows stay available as the "Hours" layout; a header button switches between them,
  and the choice is saved.
- **Overlaps side by side**: blocks that overlap share the width of the day; on a pane under 500 pixels wide at most 2
  columns, else 4, are shown and the rest collapse into a "+N" chip.
- **Shown hours**: a new setting "Timeline hours" (default `07:00-23:00`) chooses the hours shown. Tasks outside them
  are counted in "↑ N earlier" and "↓ N later" markers at the edges instead of being squeezed into the first and last
  row.
- **Planned time** in the date bar: `3h30m planned · 2 overlapping`, with the same sum as the day cards of "My day".
- **Moving and resizing**: dragging a block moves it to the time under the pointer, in steps of the new setting
  "Timeline step" (5, 10, 15, 20, 30 or 60 minutes, default 15; Alt snaps to 5 minutes). Dragging its lower edge
  sets its estimate. Dropping a task from "All day / no time" uses the same steps. On touch devices a tapped block is
  selected first and then shows handles that can be dragged; plain drags stay disabled.
- **Time ranges in task lines**: `⏰ 14:00-15:30` (and `[time::14:00-15:30]`) is read as the time 14:00 with an
  estimate of 1h30m. A new setting "Task length" chooses what is written: the estimate field
  (`⏰ 14:00 [estimate::1h30m]`, the default and today's form) or the time range.
- **Quick add** recognizes ranges: `3pm-4:30pm`, `15:00-16:30`, `3-4:30pm`, `下午3点到4点`, `3点到4点半` set the time
  and the estimate.
- **"Fit my day"** shows its dashed proposal blocks at their real place and length in the blocks layout, and a block
  is dragged to a time there instead of an hour row.
- **Calendar events** in the blocks layout sit at their start time as a one-line block with their range; their real
  height follows in the change `schedule-events-as-blocks`.

Not in this change, each a change of its own on top of this one: creating a task by dragging across empty time
(`schedule-drag-to-create`), showing the time spent inside a block (`schedule-spent-time-fill`) and calendar events as
blocks of their real height (`schedule-events-as-blocks`). The board layout of "My day" and "My week" keeps its hour
rows for now (deferred change `timeline-board-proportional`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: time ranges on `⏰` and in the time field; "Time fields" no longer excludes an end time as a way
  to write the estimate.
- `settings`: "Task length" in "Task lines"; "Timeline hours" and "Timeline step" in "Day planning".
- `planning-boards`: the two layouts of "Schedule", blocks, overlaps, shown hours, planned time, moving and resizing,
  and the proposal in the blocks layout; "Schedule timeline", "Current time in the schedule" and "Schedule
  interactions" now describe the hours layout.
- `calendar-events`: "Events in Schedule" in both layouts.
- `quick-add-parsing`: time ranges.
- `mobile`: a selected block of "Schedule" can be dragged on touch devices.

## Impact

- Code: `packages/plugin/src/view/boards/ScheduleBoard.svelte` and a new block layout beside it, the task parser and
  writer (`packages/shared/task-parser`), the quick-add parser, drag and drop (`packages/plugin/src/view/task/dragDrop`),
  a pointer-driven move and resize like `packages/plugin/src/view/controls/sortable.ts`, settings, locales, styles.
- Docs: [[lat.md/view#The Quiet Tasks view#Section#Planning boards]],
  [[lat.md/view#The Quiet Tasks view#Phone layout]], [[lat.md/data-model#Time fields]], `docs/`.
- Decisions: supersedes the rejected option "An end time on the `⏰` marker" of
  [[lat.md/decisions#Decisions#Time fields as inline fields]] and, for the blocks layout,
  [[lat.md/decisions#Decisions#An event sits in the row of its start hour]]; follows
  [[lat.md/decisions#Decisions#Read leniently, write canonically]],
  [[lat.md/decisions#Decisions#Settings never rewrite list files]],
  [[lat.md/decisions#Decisions#Timetable lengths from the estimate]],
  [[lat.md/decisions#Decisions#Time of subtasks rolls up]] and
  [[lat.md/decisions#Decisions#Pointer-driven subtask sorting]].
- Constraints: [[lat.md/constraints#Constraints#Touch devices and small screens]] (handled by pointer events on a
  selected block), [[lat.md/constraints#Constraints#Tasks plugin task format]] (the Tasks plugin has no time marker;
  neither form is read by it).
- Requirements: [[openspec:planning-boards#Schedule timeline]],
  [[openspec:planning-boards#Current time in the schedule]], [[openspec:planning-boards#Schedule interactions]],
  [[openspec:task-file-format#Time fields]], [[openspec:calendar-events#Events in Schedule]],
  [[openspec:mobile#Touch gestures]].
- Users' files: nothing changes unless the user picks "Time range" for "Task length"; then a list is written with
  ranges the next time it is saved. Resizing a block writes the task's estimate.
