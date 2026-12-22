---
status: deferred
---
> **Deferred.** Recorded while task statuses and kanban columns (`task-statuses`, `kanban-columns`) were
> designed, on 2026-12-22. A rough proposal, not scheduled; do not implement before the user picks it up.

## Why

A column of a status board can hold tasks of several statuses, e.g. "Done" holds completed and
failed tasks. Inside the column they are told apart only by their circle.

## What Changes

- A column that shows several statuses can group its cards by status, with a header per status
  inside the column.
- Unlike the group headers of tag groups, each status has one header, and its cards are collected
  below it.

## Open Questions

- Is it a choice per column or for the whole board?
- How it combines with the "Groups" toggle and with manual order.

## Capabilities

### Modified Capabilities

- `list-boards`: "Kanban layout", "Group headers in a task group".

## Impact

- Decision that binds the area: [[decisions#Group headers follow the row order]] rejects collecting
  a group under one header for tag groups; this change needs a decision of its own that limits it.
- Builds on `kanban-columns`. Related: `custom-kanban-status-columns`,
  `custom-kanban-status-drop-areas`.
