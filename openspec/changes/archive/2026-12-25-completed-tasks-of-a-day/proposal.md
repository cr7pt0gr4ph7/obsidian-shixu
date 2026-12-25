## Why

An overdue task is on today's card in "My day". Completing it there made it vanish: a completed task was shown on its
planned day only, so it was not among today's completed tasks and today's progress bar did not count it.

## What Changes

- One rule for every day: a completed or failed task is on the days it was planned for **and** on the day it was
  completed or failed. It can be on several days.
- The completed tasks of a day are listed in up to three areas: "Planned earlier, completed this day", "Completed this
  day" and "Completed on another day". The headings are left out when all of them are in the second one.
- Tasks of the first and the last area have an icon of their own in place of the check mark or cross, green or red.
- Tooltips say which tasks an area holds, and at a task's icon when it was planned or completed.
- "My day", "My week", the timeline, "Schedule", the Today panel, the status bar, "Day complete" and the views for
  apps follow the rule. "My month" lists tasks on their planned days too; its calendar still counts completion dates.
- A completed task dropped on a day it is on already stays unchanged.

Not part of this change: filters for a day (`Today`, `date:`, the matrix, `date` in the API) still ask for the planned
day.

## Impact

- Requirements added: [[openspec:planning-boards#Completed tasks of a day]].
- Requirements modified: [[openspec:planning-boards#Tasks on a day]], [[openspec:planning-boards#Day progress bar]],
  [[openspec:planning-boards#My month day stream]], [[openspec:today-panel#Today panel progress]],
  [[openspec:task-rows#Row content]],
  [[openspec:task-operations#Dropping a completed task on a day]], [[openspec:external-apps#Views for apps]],
  and the undo of the Chrome extension (wording only).
- Vault files: no change to their format.
