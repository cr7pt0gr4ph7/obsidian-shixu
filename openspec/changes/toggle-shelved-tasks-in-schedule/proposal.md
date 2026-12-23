---
status: deferred
---
## Why

"Schedule" shows shelved tasks in its hours, while the timeline of "My day" and "My week" leaves them
out. Some users want to see what they set aside for that time, others want only the tasks they mean to
do.

Deferred: the user decided to keep shelved tasks visible in "Schedule", marked with the shelf icon,
and to keep a switch as an idea for later.

## What Changes

- "Schedule" gets a toggle switch that shows or hides shelved tasks in its hours.
- While they are hidden, their events are left out; the tasks keep their date, their time and their
  place on the shelf.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: "Schedule timeline" describes the switch and which tasks are shown.

## Impact

- Builds on the shelf icon on shelved tasks in "Schedule", which is decided but not built yet.
- Code: `src/view/boards/ScheduleBoard.svelte`, the header buttons of "Schedule" and the settings that
  keep the choice.
- Open points to settle before this is taken up:
  - Whether shelved tasks are shown or hidden at first.
  - Whether the switch also applies to "All day / no time" and to the sidebar number of "Schedule".
  - Where the switch sits on phones.
  - Whether the choice is kept per device.
- Related: the deferred change `faint-shelved-tasks-in-schedule` shows these tasks fainter instead.
- lat.md sections to update: [[view#Planning boards]].
