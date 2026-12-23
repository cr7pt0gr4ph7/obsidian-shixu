---
status: deferred
---
## Why

A shelved task that still has a date and a time stays in the hours of "Schedule", among the tasks the
user means to do then. A shelf icon tells it apart only on a closer look, so a day can look fuller
than it is.

Deferred: the user decided to mark shelved tasks in "Schedule" with the shelf icon first, and to keep
a fainter display as an idea for later.

## What Changes

- In the hours of "Schedule" the event of a shelved task is shown fainter than the others.
- It possibly also gets a dashed outline and a dashed completion circle, so the difference doesn't
  depend on color alone.
- Its title stays readable in the light and the dark theme, and its menu, circle and dragging work as
  on any other event.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `planning-boards`: "Schedule timeline" describes how the event of a shelved task looks.

## Impact

- Builds on the shelf icon on shelved tasks in "Schedule", which is decided but not built yet.
- Code: `src/view/boards/ScheduleBoard.svelte` and the styles of its events.
- Open points to settle before this is taken up:
  - Whether to use dashed outlines and circles, or only the fainter color.
  - How to tell it apart from events with a proposed time, which already have a dashed look.
  - Whether the rows under "All day / no time" get the same look.
- Related: the deferred change `toggle-shelved-tasks-in-schedule` hides these tasks altogether.
- lat.md sections to update: [[view#Planning boards]].
