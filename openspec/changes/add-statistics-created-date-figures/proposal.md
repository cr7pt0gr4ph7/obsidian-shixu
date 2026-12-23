---
status: deferred
---
## Why

With "Set creation date on new tasks" on, every new task carries a `➕` date. Together with the
completion date it can tell how long tasks take, whether more tasks come in than get done, and how
old the open tasks are. None of this is shown today.

It is deferred because few vaults have the data: the setting is off by default, the Shiguangxu
import writes no created date, and tasks created before the setting was turned on have none. This
builds on `add-statistics-periods-and-year-view`.

## What Changes

- **"Flow" card** in "Statistics", shown only when enough tasks have a created date:
  - **Time to completion**: the median number of days from creation to completion of the tasks
    completed in the shown period, and how they spread over "same day", "1–2 days", "3–7 days",
    "8–30 days" and "over 30 days".
  - **Created and completed**: how many tasks were created and how many completed in the shown
    period.
  - **Age of open tasks**: how the open tasks spread over "under 1 week", "1–4 weeks", "1–3 months"
    and "over 3 months". This part shows the present and does not follow the period.
- **Every figure says what it is based on**, e.g. "based on 42 of 60 tasks", and a part is hidden
  when fewer than 20 tasks or fewer than half of them have a created date.
- **Repeating tasks are left out** of all three parts: the next occurrence of a repeating task gets
  its created date on the day the previous one is completed, so its age says nothing.

What the card cannot show: the size of the backlog in the past. Deleted tasks leave no trace, so
"created" only counts tasks that still exist.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `statistics-and-reports`: new requirements "Created date coverage", "Time to completion",
  "Created and completed" and "Age of open tasks".

## Impact

- Requirements added to `statistics-and-reports`: "Created date coverage", "Time to completion",
  "Created and completed", "Age of open tasks".
- Related requirements, unchanged: [[openspec:task-file-format#Created date]],
  [[openspec:task-operations#Next occurrence of repeating tasks]].
- lat.md sections to update: [[view#The Quiet Tasks view#Section#Statistics]],
  [[data-model#Data model#Task dates]].
- Decisions that bind the area: [[decisions#Count top-level tasks in statistics]],
  [[decisions#Next occurrence as a new copy]] (why repeating tasks are left out here),
  [[decisions#Settings never rewrite list files]] (no created dates are added to existing tasks).
- Constraints that bind the area: [[constraints#Touch devices and small screens]],
  [[constraints#Vault files change outside the plugin]] (created dates may be written by hand or
  by other plugins, and may lie after the completion date).
- Code: `packages/plugin/src/features/statistics/stats.ts` (`computeStats`), `packages/plugin/src/view/boards/StatsBoard.svelte`,
  `packages/plugin/src/styles/_stats.scss`, `packages/plugin/src/locales/`.
- Depends on `add-statistics-periods-and-year-view` for the shown period.
