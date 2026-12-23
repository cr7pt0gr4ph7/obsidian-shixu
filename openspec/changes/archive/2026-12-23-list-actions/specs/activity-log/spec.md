## ADDED Requirements

### Requirement: Lists renamed since

Entries SHALL keep the names their lists had when they were logged. "Revert" SHALL look for the entry's
tasks in the list that name belongs to now: it SHALL follow the renames logged after the entry, also
several in a row, and for a changed list on both sides of the move. A list that was deleted SHALL NOT be
followed further, unless the deletion was undone; then also to another name it came back under. If no
list has the followed name, the list that has the logged name SHALL be used. Renames made outside the
plugin, or while the log was off or since cleared from it, SHALL NOT be followed.

#### Scenario: Revert after the list was renamed
- **GIVEN** the entry `Rescheduled "a"` of the list `Work`, which was then renamed to `Job` and to `Office`
- **WHEN** the user clicks "Revert"
- **THEN** `a` in `Office` has its previous date, and the entry still names `Work`

#### Scenario: Revert a move between renamed lists
- **GIVEN** the user moved `a` from `Home` to `Work`, then renamed `Home` to `Family` and `Work` to `Job`
- **WHEN** the user clicks "Revert" on the move
- **THEN** `a` is in `Family` and no longer in `Job`

#### Scenario: Old name used again
- **GIVEN** the user completed `a` in `Work`, renamed `Work` to `Job` and created a new list `Work` in which a task `a` was completed as well
- **WHEN** the user clicks "Revert" on the first entry
- **THEN** `a` in `Job` is open again and `a` in the new `Work` stays completed
- **WHEN** the user clicks "Revert" on the entry of the new list
- **THEN** `a` in the new `Work` is open again

#### Scenario: Renamed list deleted
- **GIVEN** the user completed `a` in `Work`, renamed `Work` to `Job` and deleted `Job`
- **WHEN** the user clicks "Revert" on the completion
- **THEN** the notice says that 1 task was not found, and no list is changed

## MODIFIED Requirements

### Requirement: Reverting a logged change

Entries for a changed date (rescheduling, postponing, automatic postponing and the batch actions
"Today" and "Tomorrow"), a changed status (completing, failing, reopening and the batch action
"Complete"; not for a repeating task that got a next occurrence) and a changed list (moving and the
batch action "Move to") SHALL offer "Revert", also after a restart. "Revert" SHALL set the date
together with the postponed count (and the start date, if it moved with the date), the status or the list of each task of the entry back to the
logged value before the change. A task SHALL only be changed if the list named by the entry (see "Lists renamed since") holds a
task with the logged title that still has the logged value after the change; other tasks SHALL be
left as they are. The notice SHALL state how many tasks were reverted and how many were not found
or changed since. A revert SHALL be one undo step and SHALL be logged as an entry of its own. Other
entries SHALL NOT offer "Revert".

#### Scenario: Revert a reschedule after a restart
- **GIVEN** the user moved `Send invoice` from 2026-12-18 to 2026-12-21 and restarted Obsidian
- **WHEN** the user clicks "Revert" on the entry
- **THEN** the task's line has `📅 2026-12-18` and its previous postponed count again, and the notice reads "Reverted 1 task"

#### Scenario: Revert a batch move
- **GIVEN** the entry `Moved 12 tasks to Work`
- **WHEN** the user clicks "Revert"
- **THEN** each of the twelve tasks is appended to the list it came from and removed from `Work`

#### Scenario: Task changed since
- **GIVEN** the entry `Rescheduled "a"` from 2026-12-18 to 2026-12-21, and `a` was moved to 2026-12-24 afterwards
- **WHEN** the user clicks "Revert"
- **THEN** `a` keeps 2026-12-24 and the notice says that 1 task was changed since

#### Scenario: Some tasks of a batch are gone
- **GIVEN** an entry for four tasks moved to tomorrow, one of which was deleted afterwards
- **WHEN** the user clicks "Revert"
- **THEN** three tasks get their previous dates and the notice reads "Reverted 3 tasks, 1 not found or changed since"

#### Scenario: One of two tasks is gone
- **GIVEN** an entry for two tasks moved to `Work`, one of which was deleted afterwards
- **WHEN** the user clicks "Revert"
- **THEN** the notice reads "Reverted 1 task, 1 not found or changed since"

#### Scenario: Revert a multi-day task
- **GIVEN** the user dragged `a 🛫 2026-12-10 📅 2026-12-12` in the timeline to 2026-12-22
- **WHEN** the user clicks "Revert" on the entry
- **THEN** the task's line has `🛫 2026-12-10 📅 2026-12-12` again and no postponed count

#### Scenario: Revert a completion
- **GIVEN** the entry `Completed "a"` and `a` is still completed
- **WHEN** the user clicks "Revert"
- **THEN** `a` is open again and has no completion date

#### Scenario: Completed repeating task
- **GIVEN** the user completed a repeating task, which got its next occurrence
- **THEN** the entry offers no "Revert"

#### Scenario: Revert is undoable and logged
- **GIVEN** the user reverted the entry `Rescheduled "a"`
- **THEN** "Activity" shows the entry `Reverted: reschedule "a"` and the header shows "Undo"

#### Scenario: Entries without Revert
- **THEN** the entries `Added "a"`, `Edited "a"`, `Deleted "a"` and `Deleted list "Old" (3 tasks)` offer no "Revert"
