---
status: deferred
---
> **Deferred.** Recorded on 2027-01-01 while `schedule-proportional-timeline` was designed: the user chose to make only
> "Schedule" proportional first. Not scheduled; do not implement before the user picks it up.

## Why

The board layout of "My day" and "My week" ([[openspec:planning-boards#Timeline columns]]) still puts each timed task in
the row of its hour, and an hour's row grows with its events. Once "Schedule" shows tasks as blocks of their length,
the same task looks different on the two boards, and a week cannot be read for how full each day is.

## What Changes

- Each day's column of the board layout shows timed tasks as blocks by start and estimate, as "Blocks in the schedule"
  does, with the same default length, overlap columns, edge markers and steps.
- Hour rows no longer grow with their events; all columns share one time scale, so the days stay aligned by
  construction.
- Moving and resizing blocks, and the touch handles of a selected block, work in every column; dropping on another
  column moves the task to that day.
- The header of a day column shows its planned time and overlaps.

Open before this can be designed:

- At seven columns of 120 pixels, how many blocks may sit side by side before "+N"? One, two?
- Should the board layout also offer the hour rows as a second layout, as "Schedule" does?
- Do multi-day bars and chips of the "All day" strip change?

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: "Timeline hours", "Timeline drops", "Current time in the timeline" and "Timeline in narrow panes".
- `mobile`: the board layout on phones.

## Dependencies

- Requires `schedule-proportional-timeline` (the blocks, their settings and the pointer-driven moving and resizing). It
  must be implemented and archived first.

## Impact

- Code: the timeline board of `packages/plugin/src/view/boards/`, sharing the block layout of "Schedule".
- Docs: [[lat.md/view#The Quiet Tasks view#Section#Planning boards]].
- Decisions: [[lat.md/decisions#Decisions#Hour rows grow with their events]] would be superseded;
  [[lat.md/decisions#Decisions#Timeline as the board layout of My day and My week]] binds the area.
- Constraints: [[lat.md/constraints#Constraints#Touch devices and small screens]].
- Requirements: [[openspec:planning-boards#Timeline hours]], [[openspec:planning-boards#Timeline drops]],
  [[openspec:planning-boards#Timeline in narrow panes]].
- Users' files: none beyond what `schedule-proportional-timeline` writes.
