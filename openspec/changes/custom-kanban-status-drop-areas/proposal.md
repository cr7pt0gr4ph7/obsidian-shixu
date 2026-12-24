---
status: deferred
---
> **Deferred.** Recorded while task statuses and kanban columns (`task-statuses`, `kanban-columns`) were
> designed, on 2026-12-22. A rough proposal, not scheduled; do not implement before the user picks it up.

## Why

A drop on a column of a status board sets one status, the first of the column's type. A column that
stands for several statuses offers no way to choose among them while dragging: a card dropped on
"Done" is always completed, never failed.

## What Changes

- A column can have several drop areas, one per status it accepts. While a card is dragged over the
  column, the areas appear with a hint that names the status each would set ("Completed", "Failed").
- Dropping on an area sets that status; the column's default area is the one used today.

## Open Questions

- Where the areas are shown: across the column, at its foot, or on the group headers of
  `custom-kanban-status-groups`.
- Whether the areas are defined with the columns (`custom-kanban-status-columns`) or follow from
  the statuses of the column.
- Keyboard and touch: cards cannot be dragged on touch devices.

## Capabilities

### Modified Capabilities

- `list-boards`: "Kanban layout", "Drag and drop in list boards".

## Impact

- Constraint that binds the area: [[constraints#Touch devices and small screens]].
- Builds on `kanban-columns`. Related: `custom-kanban-status-columns`,
  `custom-kanban-status-groups`.
- Code: the drop targets in `packages/plugin/src/view/task/dragDrop.ts`, styles.
