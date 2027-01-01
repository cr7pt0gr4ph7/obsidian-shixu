## Why

A task's length could be written in two ways: as its estimate, or as a duration tag such as `#5min` that the settings
gave a number of minutes. The estimate alone is enough.

## What Changes

- **BREAKING**: tags no longer give a task a length. "What now?" and "Fit my day" read only the estimate.
- Without an estimate, a task's length is unknown to the time hints of "What now?", and "Fit my day" plans the
  "Default task length in minutes".
- The setting "Duration tags" is removed. A saved value is ignored.

## Impact

- Requirements modified: [[openspec:what-now#Time hint]], [[openspec:planning-boards#Timetable placement rule]],
  [[openspec:settings#Day planning settings]], [[openspec:settings#What now settings]].
- Code: `packages/shared/task-views/src/whatNow.ts`, `packages/plugin/src/view/boards/timetable.ts`, settings, locales.
- Docs: [[lat.md/decisions#Decisions#Length only from the estimate]], `docs/`, README.
- Vault files: no change. Tags such as `#5min` stay in the task lines as ordinary tags.
