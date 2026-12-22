---
status: deferred
---
> **Deferred.** Recorded while task statuses and kanban columns (`task-statuses`, `kanban-columns`) were
> designed, on 2026-12-22. A rough proposal, not scheduled; do not implement before the user picks it up.

## Why

A status board has one column per status type: To do / In progress / Waiting / Done. Users with
statuses of their own ("Review", "Testing") cannot give them a column, and cannot leave one out.

## What Changes

- The columns of a status board can be defined: each has a title and the statuses it shows, in the
  order the user gives them. One status is the one a drop on the column sets.
- The default stays one column per type.

## Open Questions

- Defined once for all boards, or per list?
- Where a task goes whose status is in no column.
- Where the definition is kept for a list whose appearance is stored in the frontmatter.

## Capabilities

### Modified Capabilities

- `list-boards`: "Kanban layout".
- `task-statuses`: the settings page.

## Impact

- Builds on `kanban-columns`. Related: `custom-kanban-status-groups`,
  `custom-kanban-status-drop-areas`.
- Code: the column model of the kanban board, the settings.
