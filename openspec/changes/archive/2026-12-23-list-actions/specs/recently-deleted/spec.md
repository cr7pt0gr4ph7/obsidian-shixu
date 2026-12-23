## MODIFIED Requirements

### Requirement: Restoring a deleted task

"Restore" SHALL append the task with its subtasks and note at the end of the top-level tasks of the
list it was deleted from, remove its entry from the deleted tasks file and show a notice naming the
list. If that list was renamed since, "Restore" SHALL use it under its new name (see activity-log "Lists
renamed since"). If the list no longer exists, the plugin SHALL create it as "New list" does, under
its last known name, and say so in the notice. A subtask deleted on its own SHALL be appended as the last subtask of the first task of
that list with the parent's title, or as a top-level task if there is none. "Restore to list" SHALL
append the task as a top-level task to the chosen list instead. A restored task SHALL keep its
status, dates and fields as they were when it was deleted.

#### Scenario: Restore to the original list
- **GIVEN** `Send invoice` with a note and a subtask was deleted from the list `Work`
- **WHEN** the user clicks "Restore" on its row
- **THEN** the task with its note and subtask is the last top-level task of `Work.md`, the row is gone and the notice reads `Restored to "Work"`

#### Scenario: Original list no longer exists
- **GIVEN** `a` was deleted from the list `Old` and `Old` was deleted afterwards
- **WHEN** the user clicks "Restore" on the row of `a`
- **THEN** the list `Old` is created with `a` in it and the notice says that the list was created

#### Scenario: List renamed since
- **GIVEN** `a` was deleted from the list `Work`, which was then renamed to `Job`
- **WHEN** the user clicks "Restore" on the row of `a`
- **THEN** `a` is in `Job.md`, no list `Work` is created and the notice reads `Restored to "Job"`

#### Scenario: List renamed since and old name used again
- **GIVEN** `a` was deleted from the list `Work`, which was then renamed to `Job`, and a new list `Work` was created
- **WHEN** the user clicks "Restore" on the row of `a`
- **THEN** `a` is in `Job.md` and the new `Work.md` is unchanged

#### Scenario: Restore a subtask under its parent
- **GIVEN** the subtask `c` of `p` was deleted from the list `Work`, and `Work` still holds a task `p`
- **WHEN** the user restores `c`
- **THEN** `c` is the last subtask of `p`

#### Scenario: Parent no longer exists
- **GIVEN** the subtask `c` of `p` was deleted from the list `Work`, and `Work` no longer holds a task `p`
- **WHEN** the user restores `c`
- **THEN** `c` is the last top-level task of `Work`

#### Scenario: Restore to another list
- **GIVEN** `a` was deleted from the list `Work`
- **WHEN** the user chooses "Restore to list" → `Home` in the row's menu
- **THEN** `a` is appended to `Home.md` and the row is gone

#### Scenario: Completed task stays completed
- **GIVEN** the task `- [x] a 📅 2026-12-03 ✅ 2026-12-03` was deleted
- **WHEN** the user restores it
- **THEN** its line in the list file is `- [x] a 📅 2026-12-03 ✅ 2026-12-03`
