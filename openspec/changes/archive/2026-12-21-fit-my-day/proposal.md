## Why

The Schedule board is filled by hand: each untimed task of the day has to be dragged onto an hour
slot. Most days nobody does that, so "All day / no time" holds everything and the timeline stays
empty. A button that proposes a timetable for the day, which the user adjusts and applies in one
step, makes the timeline useful without that work.

## What Changes

- A button "Fit my day" on the Schedule board proposes times for the shown day's open tasks without
  a time. It places them in the free parts of the working hours, around the tasks that already have
  a time, in the board's current sort order ("Priority first": important and urgent first;
  "Manual": the day's own order from "My day"), each with a default length and a break after it.
- The proposal is a preview: dashed blocks in the timeline with their time range, and a bar with
  "Apply" and "Discard". Nothing is written until "Apply". On a desktop the user drags a block to
  another hour or removes it with `✕`; on a touch device, where dragging is off, tapping a block
  opens a menu ("Earlier", "Later", "Morning", "Afternoon", "Not today").
- Tasks that do not fit are listed under "Did not fit" with a button "Move to tomorrow".
- "Apply" writes each task's `⏰` time and a marker field `[proposed::yes]`, as one undo step.
  Dates are not changed.
- A proposed time belongs to its day: it is removed when the task's date changes (auto-postpone,
  "Tomorrow", a drop on another day) and is not copied to the next occurrence of a repeating task.
  A time the user sets by hand loses the marker and counts as fixed from then on.
- On a day that already has proposed times the button reads "Re-fit" ("Re-fit from now" on today):
  it plans the open tasks with a proposed time again, together with the tasks without a time.
- New settings under "Day planning": "Working hours" (`09:00-12:30, 14:00-18:00`), "Default task
  length" (30 minutes) and "Break between tasks" (10 minutes). The marker's field name is
  configurable under "Field names" like the other task fields.

Not in this change: task lengths from an `[estimate::…]` field, calendar events from feeds as busy
time, timeline blocks whose height shows their length, and a saved "morning" / "afternoon"
preference per task. The design keeps a place for each (see `design.md`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: new requirements for the "Fit my day" button, the placement rule, the preview
  and its controls, "Did not fit" and how events with a proposed time are shown.
- `task-operations`: new requirements "Applying a proposed timetable" and "Proposed times belong to
  their day"; "Automatic postponing of overdue tasks" and "Next occurrence of repeating tasks" drop
  proposed times.
- `task-file-format`: new requirement "Proposed time marker"; "Status and field attributes",
  "Writing task lines" and "Configurable field names" include the new field.
- `settings`: new requirement "Day planning settings"; "Markdown field settings", "Initial field
  names" and "Completing partly saved field names" include the new field name.
- `mobile`: "Mobile overflow menu" offers the button in "Schedule".

## Impact

- Code: a new placement function (pure, no Obsidian imports) with its tests;
  `src/view/boards/ScheduleBoard.svelte` (button, preview, controls); `src/store.ts` (the marker
  field in the parser and writer, one batch operation for "Apply", dropping proposed times when a
  date changes and in the next-occurrence copy); `src/settings.ts` and the settings tab
  (`src/main.ts`); the mobile `⋯` menu; English and Chinese texts.
- Users' files: a task line gains `⏰ HH:MM [proposed::yes]` only when the user presses "Apply".
  Files are not rewritten when a setting changes.
- lat.md sections this change touches: [[view#The Quiet Tasks view#Section#Planning boards]],
  [[task-lifecycle#Task lifecycle#Rescheduling]],
  [[task-lifecycle#Task lifecycle#Rescheduling#Auto-postpone]], [[task-lifecycle#Task lifecycle#Undo]],
  [[data-model#Data model#Task dates]], [[settings#Settings and language#Settings]] and
  [[view#The Quiet Tasks view#Phone layout]].
- Decisions that bind the area: [[decisions#Plain Markdown as the only data store]] (the plan is
  kept in the task lines, not in plugin data), [[decisions#Configurable field names]],
  [[decisions#Tasks plugin emoji syntax with inline fields]], [[decisions#Undo by file snapshots]],
  [[decisions#Auto-postpone overdue tasks]] (now also removes proposed times, outside the undo
  history), [[decisions#Next occurrence as a new copy]], [[decisions#Shelving keeps the date]]
  (shelved tasks are not planned) and [[decisions#Settings never rewrite list files]].
- Constraints that bind the area: [[constraints#Touch devices and small screens]] (no dragging on
  touch, so the preview has a tap menu), [[constraints#Vault files change outside the plugin]] (an
  open preview is recomputed) and [[constraints#Inline field syntax]].
- Requirements added: `[[openspec:planning-boards#Fit my day button]]`,
  `[[openspec:planning-boards#Timetable placement rule]]`,
  `[[openspec:planning-boards#Timetable preview]]`,
  `[[openspec:planning-boards#Adjusting the timetable preview]]`,
  `[[openspec:planning-boards#Tasks that did not fit]]`,
  `[[openspec:planning-boards#Events with a proposed time]]`,
  `[[openspec:task-operations#Applying a proposed timetable]]`,
  `[[openspec:task-operations#Proposed times belong to their day]]`,
  `[[openspec:task-file-format#Proposed time marker]]` and
  `[[openspec:settings#Day planning settings]]`.
- Requirements modified: [[openspec:task-operations#Automatic postponing of overdue tasks]],
  [[openspec:task-operations#Next occurrence of repeating tasks]],
  [[openspec:task-file-format#Status and field attributes]],
  [[openspec:task-file-format#Writing task lines]],
  [[openspec:task-file-format#Configurable field names]],
  [[openspec:settings#Markdown field settings]], [[openspec:settings#Initial field names]],
  [[openspec:settings#Completing partly saved field names]] and
  [[openspec:mobile#Mobile overflow menu]].
