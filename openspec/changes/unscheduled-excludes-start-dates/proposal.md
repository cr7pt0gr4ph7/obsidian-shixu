## Why

The "Unscheduled" board shows every top-level task without a date, including tasks that have only a
start date (`🛫`). Its sidebar badge counts only open tasks with neither a date nor a start date.
So the board can list tasks the badge does not count, and a task the user already planned with a
start date still shows up for triage.

## What Changes

- "Unscheduled" shows only top-level tasks with neither a date (`📅`/`⏳`) nor a start date (`🛫`).
- The board, the sidebar badge and the matrix's "No date" filter then use the same rule for which
  tasks are unscheduled. The badge still counts only open tasks, and the board also lists completed
  ones unless "Hide completed" is on.
- The matrix spec states the rule its "Dated" and "No date" filters already follow: a task is dated
  if it has a date or a start date.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `unscheduled-and-recurring-boards`: "Unscheduled board" excludes tasks that have a start date.
- `matrix-board`: new requirement "Dated and undated filter" defines "Dated" and "No date" by date
  or start date, as the code already does.

## Impact

- Code: the filter in `src/view/boards/undated.ts` (today `!t.due`). The sidebar count in
  `src/view/rail/rail.ts` already uses `!t.due && !t.startDate`. One shared predicate keeps them in
  step. The matrix's "No date" filter in `src/view/boards/quadrant.ts` already uses the same
  condition and can use the predicate too, without a change in behavior.
- Users: tasks with only a start date no longer appear on "Unscheduled". They still appear in their
  list and on the planning boards from their start date.
