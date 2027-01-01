## Why

With blocks of their real length in "Schedule" (`schedule-proportional-timeline`), the natural way to plan an hour is to
mark it: press on the empty part of the day and drag down to the end. Today a click opens "New task" with a start
time only, and the length has to be typed as `est 1h` or set afterwards by resizing.

## What Changes

- In the blocks layout, pressing on the empty part of the day and dragging down or up with a mouse or pen shows a
  dashed block with its range, snapped to "Timeline step" (Alt for 5 minutes). Releasing opens "New task" with the
  shown day, the start time and the length as estimate.
- "New task" gets an "Estimate" input after the time, filled from the context and from a range or estimate typed in
  the title.
- A plain click still opens "New task" with the time under the pointer and no estimate. Touch devices keep the tap;
  a drag there scrolls.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: drag to create in the blocks layout.
- `new-task-dialog`: the "Estimate" input.

## Dependencies

- Stacked on `schedule-proportional-timeline` (blocks layout, "Timeline step", `Clicks in the blocks layout`). It must be
  implemented first; this change's pull request builds on that one's.

## Impact

- Code: the block layout of `packages/plugin/src/view/boards/ScheduleBoard.svelte`, the dialog
  (`packages/plugin/src/view/modals/`), its presets from the context, locales.
- Decisions: [[lat.md/decisions#Decisions#Pointer-driven subtask sorting]] (pointer events, as for moving blocks).
- Constraints: [[lat.md/constraints#Constraints#Touch devices and small screens]].
- Requirements: [[openspec:new-task-dialog#Presets from the context]], [[openspec:new-task-dialog#Dialog fields]].
- Users' files: none; the created task is written as any other.
