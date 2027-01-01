## Why

In the blocks layout of `schedule-proportional-timeline` a calendar event is still a one-line block at its start. A
two-hour meeting looks like a five-minute call, the hours it covers look free, and a task placed into it does not look
like a clash. This was the original reason for the deferred proportional timeline.

## What Changes

- In the blocks layout a timed event is a block from its start to its end, with its calendar icon in place of a
  completion circle, as today.
- An event that started the day before, or lies partly outside "Timeline hours", is cut off at the edge and keeps its
  full range.
- Event blocks share the overlap columns with tasks, so a task during a meeting shows beside it. They stay read-only:
  no dragging or resizing, no planned time.
- The hours layout is unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `calendar-events`: "Events in Schedule" in the blocks layout.

## Dependencies

- Stacked on `schedule-spent-time-fill`, which is stacked on `schedule-drag-to-create` and
  `schedule-proportional-timeline`. It needs only the blocks of `schedule-proportional-timeline` and could move down
  the stack if that is easier to merge.

## Impact

- Code: the event block of `packages/plugin/src/view/boards/ScheduleBoard.svelte`, the overlap layout, styles.
- Decisions: supersedes [[lat.md/decisions#Decisions#An event sits in the row of its start hour]] for the blocks
  layout, taking up its deferred option; follows [[lat.md/decisions#Decisions#Calendar events are not tasks]].
- Requirements: [[openspec:calendar-events#Events in Schedule]].
- Users' files: none.
