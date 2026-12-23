---
status: deferred
---
> **Deferred.** Recorded while calendar events (`calendar-events`) were designed, on 2026-12-21.
> Not scheduled; do not implement before the user picks it up.

## Why

"Schedule" has one row per hour, and everything in a row looks the same size. With `calendar-events`
a meeting from 09:00 to 11:00 sits in the 09:00 row only, so the 10:00 row looks free although it is
not. The user cannot see at a glance how full the day is, which hours are really open, or which
events overlap.

## What Changes

- The timeline of "Schedule" becomes proportional, as in a calendar app: a calendar event is a block
  that starts at its start time and is as tall as it is long. A 30-minute event is half as tall as
  an hour.
- Events and tasks that overlap are shown side by side.
- A timed task is a block of a default length (30 minutes), since tasks have no duration.
- The current-time line sits at the exact minute.
- Dropping a task on the timeline sets its time to the quarter hour under the pointer instead of the
  full hour. Clicking an empty spot opens "New task" with that time.
- Events before 07:00 and after 23:00 are reached by scrolling; the board opens scrolled to 07:00 or
  to the current time.
- On phones the timeline keeps its proportions and scrolls vertically.

Open before this can be designed:

- Should tasks get a duration or an end time (a new field in the task line), or stay at a default
  length?
- Should the hourly rows stay available as a second layout of "Schedule"?
- How many blocks may sit side by side on a phone before they collapse into "+n"?

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: "Schedule timeline" (blocks by time and length, the hours shown), "Current time
  in the schedule" (the line at the minute) and "Schedule interactions" (drops and clicks at a
  quarter hour).
- `calendar-events`: "Events in Schedule" (blocks with a height; events side by side).
- `mobile`: the timeline in the phone layout.

## Dependencies

- Requires `calendar-events`. It must be implemented and archived first; without events, nothing in
  the timeline has a length.

## Impact

- Code: `packages/plugin/src/view/boards/ScheduleBoard.svelte`, the event row of `calendar-events`, drag and drop
  (`packages/plugin/src/view/task/dragDrop`), styles.
- Docs: [[lat.md/view#The Quiet Tasks view#Section#Planning boards]],
  [[lat.md/view#The Quiet Tasks view#Phone layout]].
- Decisions that bind the area: the decision "An event sits in the row of its start hour" that
  `calendar-events` records would be superseded;
  [[lat.md/decisions#Decisions#Plain Markdown as the only data store]] and
  [[lat.md/decisions#Decisions#Tasks plugin emoji syntax with inline fields]] if tasks get a
  duration.
- Constraints: [[lat.md/constraints#Constraints#Touch devices and small screens]] (no drag and drop
  with touch; narrow columns).
- Requirements: [[openspec:planning-boards#Schedule timeline]],
  [[openspec:planning-boards#Current time in the schedule]],
  [[openspec:planning-boards#Schedule interactions]].
- Users' files: none, unless tasks get a duration field.
