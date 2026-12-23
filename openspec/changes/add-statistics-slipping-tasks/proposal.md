---
status: deferred
---
## Why

"Statistics" tells how many open tasks are postponed or overdue, but not which ones. The tasks that
keep slipping are the ones worth a decision: do them, split them, or drop them. Failed tasks are
recorded with a `❌` date, but no figure shows them.

This builds on `add-statistics-periods-and-year-view`. It was left out of that change to keep it
small.

## What Changes

- **"Slipping tasks" card** in the part of "Statistics" that shows the present: the five open tasks
  that slipped the most days, with the number of days. A click on a task opens it in the detail
  drawer. The card is hidden while no open task has slipped.
- "Days slipped" is the task's postponed counter plus the days it is overdue now, so the card works
  with "Auto-postpone overdue tasks" on and off.
- **Failed tasks in the period summary**: the summary of the shown period also names the number of
  tasks that failed in it, when there are any.

What the card cannot show: how often a task was postponed (the counter counts days, not
postponements), and slips before the last time the counter was reset (moving a task to today or
earlier, or removing its date, resets it).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `statistics-and-reports`: new requirements "Slipping tasks" and "Failed tasks in the period".

## Impact

- Requirements added to `statistics-and-reports`: "Slipping tasks", "Failed tasks in the period".
- Related requirements, unchanged: [[openspec:statistics-and-reports#Streak and open tasks cards]]
  (the count of postponed or overdue tasks), [[openspec:task-operations#Postponed counter]],
  [[openspec:task-operations#Automatic postponing of overdue tasks]].
- lat.md sections to update: [[view#The Quiet Tasks view#Section#Statistics]],
  [[data-model#Data model#Postponed counter]].
- Decisions that bind the area: [[decisions#Count top-level tasks in statistics]],
  [[decisions#Auto-postpone overdue tasks]], [[decisions#Shelving keeps the date]] (shelved tasks
  are set aside on purpose and are left out).
- Constraints that bind the area: [[constraints#Touch devices and small screens]].
- Code: `packages/plugin/src/features/statistics/stats.ts` (`computeStats`), `packages/plugin/src/view/boards/StatsBoard.svelte`,
  `packages/plugin/src/styles/_stats.scss`, `packages/plugin/src/locales/`.
- Depends on `add-statistics-periods-and-year-view` for the period summary.
