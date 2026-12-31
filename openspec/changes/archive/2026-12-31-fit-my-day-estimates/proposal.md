## Why

"Fit my day" planned every task with the same default length, whatever its estimate. A task estimated at two hours got
half an hour, and a two-hour appointment blocked half an hour of the day.

## What Changes

- A task is planned with its remaining estimate (at least 5 minutes), otherwise with its shortest duration tag, as in
  "What now?". "Default task length in minutes" is for tasks that have neither.
- A task with a time of its own keeps its whole estimate free, whatever time was tracked.
- A task longer than every working period is listed under "Did not fit"; tasks are still not split.
- Moving a block keeps its length.
- The descriptions of "Default task length in minutes" and "Duration tags" say so.

## Impact

- Requirements modified: [[openspec:planning-boards#Timetable placement rule]],
  [[openspec:planning-boards#Adjusting the timetable preview]], [[openspec:settings#Day planning settings]].
- Code: `packages/plugin/src/view/boards/timetable.ts`, `packages/task-views/src/whatNow.ts`, locales.
- Docs: [[lat.md/decisions#Decisions#Timetable lengths from the estimate]], `docs/fit-my-day.md`.
- Vault files: no change to their format.
