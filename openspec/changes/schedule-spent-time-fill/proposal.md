## Why

A block in "Schedule" (`schedule-proportional-timeline`) shows how long a task is planned to take, but not how much of
it is done. The row already shows `1h / 1h30m`; on the timeline the user has to open the task to see whether the
afternoon's work is half done or already over its estimate.

## What Changes

- A block of a task with an estimate and spent time fills from its top with a tint of its list's color, in proportion
  to the time spent, as the row counts it (own plus subtasks').
- Spent time above the estimate fills the whole block and marks its lower edge in the highlight color that rows use
  for an overrun.
- The tooltip adds `<spent> / <estimate>`.
- Blocks without an estimate show no fill, since their length is only the default.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: spent time in the blocks of "Schedule".

## Dependencies

- Stacked on `schedule-drag-to-create`, which is stacked on `schedule-proportional-timeline`. It needs only the blocks
  of `schedule-proportional-timeline` and could move down the stack if that is easier to merge.

## Impact

- Code: the block component of `packages/plugin/src/view/boards/ScheduleBoard.svelte`, styles.
- Decisions: [[lat.md/decisions#Decisions#Time of subtasks rolls up]].
- Requirements: [[openspec:task-rows#Time on rows]].
- Users' files: none.
