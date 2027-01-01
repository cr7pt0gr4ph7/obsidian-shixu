## Context

"Schedule" ([[openspec:planning-boards#Schedule timeline]]) puts each timed task in the row of its hour. Tasks have a
length in `[estimate::…]` ([[openspec:task-file-format#Time fields]]); "Fit my day" already treats a fixed task as busy
from its time for its whole estimate, and for the "Default task length in minutes" without one
([[lat.md/decisions#Decisions#Timetable lengths from the estimate]]). Calendar events have a start and an end.

The user settled the open questions of this change on 2027-01-01 with choice cards; this design records the answers.

## Goals / Non-Goals

**Goals:** show how long tasks take and where they overlap, place and resize them at finer steps, write a length as
a time range for those who prefer it, keep every existing file and older plugin versions working.

**Non-Goals:** a duration field of its own (the estimate is the length); splitting a task over several blocks; the
board layout of "My day" and "My week" (deferred change `timeline-board-proportional`); creating by dragging, spent
time in blocks and events of their real height (the stacked changes `schedule-drag-to-create`,
`schedule-spent-time-fill`, `schedule-events-as-blocks`).

## Decisions

### The estimate is the length of a block

A block is as long as the estimate shown on the task's row ([[openspec:task-rows#Time on rows]]): its own, or the sum of
its subtasks'. Without one it gets the "Default task length in minutes", as "Fit my day" counts it, and a faded lower
edge that says the length is a guess.

<option outcome="rejected">

A new `[duration::…]` or `[end::…]` field: a second number for what the estimate already says, which "Fit my day",
"What now?" and the planned time would have to choose between.

</option>

### Time ranges as a second way to write the estimate

`⏰ 14:00-15:30` and `[time::14:00-15:30]` are read as the time 14:00 and the estimate 1h30m. The setting "Task length"
chooses what a save writes: "Estimate field" (`⏰ 14:00 [estimate::1h30m]`, default for new and existing
installations) or "Time range". The range is written only for a task with a time and an own estimate under 24 hours;
an estimate without a time, a rolled-up estimate and a longer one stay in the estimate field. With the time written as
a field, the range goes into it (`[time::14:00-15:30]`), as the user chose.

This supersedes the rejected option "An end time on the `⏰` marker" of
[[lat.md/decisions#Decisions#Time fields as inline fields]]: the user wants the range for readability, and reading both
forms keeps every file working ([[lat.md/decisions#Decisions#Read leniently, write canonically]]).

<option outcome="rejected">

Reading ranges but always writing the estimate field: no setting, but the readable form would be rewritten on every
save.

</option>

<consequence kind="bad">

Older plugin versions read only `⏰ 14:00` from a range and keep `-15:30` in the title; their next save loses the
length. `[time::14:00-15:30]` is not a time to them, so they lose the time too. The description of "Task length" says
so. Dataview reads a range as text, not as a time or a duration.

</consequence>

When a line has both a range and an estimate field, the range wins and the field is dropped on the next save: they can
only disagree after a hand edit, and the range is what the user reads next to the time.

### Two layouts, blocks by default

The hourly rows stay as the "Hours" layout, saved like the layouts of "My day" and "My week"
([[openspec:planning-boards#Planning board layouts]]). "Blocks" is the default also for existing installations, because
it is what the change is for; switching back is one click.

### Shown hours as a setting, markers for the rest

"Timeline hours" (whole hours, default `07:00-23:00`) chooses the hours both layouts show. In the blocks layout a task
outside them is counted in "↑ N earlier" / "↓ N later" at the edge; clicking a marker lists those tasks. The hours
layout keeps its rule of showing them in the first and last row. A block across an edge is cut off there and shows
its full range.

<option outcome="rejected">

Scrolling through all 24 hours: nothing is hidden, but most days would scroll through empty nights.

</option>

<option outcome="rejected">

Following "Working hours": the timeline would change when the user tunes "Fit my day", and the hours between two
periods would disappear.

</option>

### Overlaps side by side, "+N" on narrow panes

Overlapping blocks (and events) split the width of the day into columns, in order of start. At most 4 columns are
shown, 2 on panes under 500 pixels; the rest collapse into a "+N" chip that lists them.

### Steps for moving and resizing

Drops and resizing snap to "Timeline step" (5, 10, 15, 20, 30 or 60 minutes, default 15). Holding Alt snaps to 5
minutes. Resizing writes the task's own estimate, also for a parent whose estimate came from its subtasks; it then wins
over the sum as on the row ([[lat.md/decisions#Decisions#Time of subtasks rolls up]]). Moving keeps the length. Each
change is written when the pointer is released, as one undo step.

A block with a proposed time that the user moves gets a fixed time: the proposed marker is removed, as the user has
chosen the time. Resizing keeps the marker.

### Touch: select first, then drag

Touch devices have no HTML drag and drop ([[lat.md/constraints#Constraints#Touch devices and small screens]]). The
first tap on a block selects it and shows a move handle and a resize handle; a second tap opens the drawer, as a tap
does today. The handles use pointer events like [[lat.md/decisions#Decisions#Pointer-driven subtask sorting]]. A drag
that starts on an unselected block scrolls the board, so scrolling keeps working. Long-press still opens the menu.

<option outcome="rejected">

Editing only in the drawer and the menu: nothing new to learn, but the main thing the board is for would not work on
phones.

</option>

### Calendar events in the blocks layout

Until `schedule-events-as-blocks`, an event in the blocks layout is a one-line block at its start with its range. It
takes part in the overlap columns but not in the planned time, and it cannot be dragged
([[lat.md/decisions#Decisions#Calendar events are not tasks]]).

## Risks / Trade-offs

- Mixed plugin versions on synced devices lose lengths written as ranges → "Estimate field" stays the default, and the
  setting's description warns.
- A long title in a 15-minute block does not fit → blocks have a minimum height of one text line; the tooltip shows
  the full title.
- Two drag systems (HTML drag and drop from rows, pointer events on blocks) → one function computes the drop time
  from the pointer position for both.

## Migration Plan

No file is rewritten. The new settings get their defaults on first start
([[lat.md/decisions#Decisions#Freeze defaults on first launch]]). When implemented, `lat.md/` gets decisions for the
sections above, [[lat.md/decisions#Decisions#Time fields as inline fields]] and
[[lat.md/decisions#Decisions#An event sits in the row of its start hour]] are marked as superseded in their rejected
or deferred options, and `docs/` describe the two layouts.
