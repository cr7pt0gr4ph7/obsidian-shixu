## MODIFIED Requirements

### Requirement: Batch actions

In batch mode the user SHALL be able to select several tasks, top-level tasks and subtasks (see
"Batch actions on subtasks"), and apply one action to all of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Today" and
"Tomorrow" (reschedule; completed and failed tasks: see task-rows "Completion date from the task menu"), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped), "Edit details" (see "Editing several tasks at once") and "Delete". The actions SHALL apply only to the selected tasks the current
board shows (see "Batch selection per view" in task-rows); while no such task is selected, every action SHALL be
disabled. After the action, batch mode SHALL stay on with the same tasks selected, except deleted ones, so that another action can
follow (see task-rows "Leaving batch mode"), and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow, and batch mode stays on with the three tasks selected

#### Scenario: Nothing selected
- **WHEN** batch mode is on and no task is selected
- **THEN** every action of the bar is disabled
- **WHEN** the user selects a task
- **THEN** the actions are enabled

#### Scenario: Batch complete
- **GIVEN** batch mode with an open task, a completed task and an open repeating task selected
- **WHEN** the user clicks "Complete"
- **THEN** the two open tasks are completed, the repeating task gets its next occurrence and the notice reads "Completed 2 tasks"

#### Scenario: Batch move skips tasks already in the list
- **GIVEN** one selected task in `Home` and two in `Work`
- **WHEN** the user picks `Home` in "Move to"
- **THEN** the two tasks of `Work` are moved and the notice reports 2 tasks

#### Scenario: Batch delete
- **WHEN** the user selects three tasks and clicks "Delete"
- **THEN** the three tasks are removed, the notice reads "Deleted 3 tasks", and batch mode stays on with nothing selected

#### Scenario: Two batch actions in a row
- **GIVEN** batch mode with two tasks of `Home` selected
- **WHEN** the user clicks "Tomorrow" and then picks `Work` in "Move to"
- **THEN** both tasks are in `Work` with tomorrow's date and still selected, and "Move to" shows its label again

#### Scenario: One undo step
- **GIVEN** the user moved three tasks to today with a batch action
- **WHEN** the user undoes once
- **THEN** all three tasks have their previous dates again

### Requirement: Batch bar menu

The batch bar SHALL end with a `⋯` button, labelled "More options", that opens the task menu of the
selection (see task-rows "Task menu of a batch selection"), also when only one task is selected. It
SHALL be disabled while nothing is selected.

#### Scenario: Open the menu from the bar
- **GIVEN** batch mode with the tasks `a` and `c` selected
- **WHEN** the user clicks `⋯` in the batch bar
- **THEN** the menu has the entries a right-click on `a` shows, and "Mark failed" marks `a` and `c` as failed

#### Scenario: One selected task
- **GIVEN** batch mode with only `a` selected
- **WHEN** the user clicks `⋯` in the batch bar and chooses "Postpone one week"
- **THEN** `a` is postponed by a week, and batch mode stays on with `a` selected

### Requirement: Editing several tasks at once

"Edit details" in the batch bar and in the menu of the selection SHALL open the batch details (see
task-detail "Batch details dialog"). Applying them SHALL change the chosen fields of every selected
task, subtasks included, as the same edit of that one task in its details would: the postponed count
follows each task's own old date, a quick date button follows the rules of the buttons for open
tasks, a start date gives a task without a date its date, a proposed time is dropped with its day,
the first person of a task sets its "since" date to today and removing the last one clears it.
Blockers and people SHALL only change on open tasks. A chosen list SHALL move the tasks with their
subtasks as "Move to" does, with links of tasks they block kept. All changes of one apply SHALL be one
undo step and one entry of the activity log. Afterwards batch mode SHALL stay on with the same tasks selected and a notice SHALL
report how many tasks were changed; tasks that have all the values already SHALL NOT count, and
without a changed task there SHALL be no undo step.

#### Scenario: One undo step and one log entry
- **GIVEN** three tasks of two lists are selected
- **WHEN** the user picks "Tomorrow", adds the tag `trip` and applies
- **THEN** all three have both, the notice reads "Changed 3 tasks" and the activity log has one new entry for 3 tasks
- **WHEN** the user undoes once
- **THEN** both list files are as before

#### Scenario: Postponed count per task
- **GIVEN** a is due 2026-12-06 and was postponed 2 days, b is due 2026-12-09, and c is due 2026-12-20 and was postponed 4 days
- **WHEN** the user sets the date of all three to 2026-12-10
- **THEN** a is postponed 6 days, b 1 day and c still 4 days

#### Scenario: Clear the dates
- **GIVEN** a with start date, date and deadline, and b with a date are selected
- **WHEN** the user clicks "Clear" and applies
- **THEN** neither has a start date, date or postponed count, and a keeps its deadline

#### Scenario: Start date without a date
- **GIVEN** a without a date and b due 2026-12-09 are selected
- **WHEN** the user sets the start date 2026-12-07
- **THEN** a has the date 2026-12-07 and b keeps its date

#### Scenario: Move to a list with blockers
- **GIVEN** a of `Home` with its subtask s and w of `Work` are selected, and b is blocked by a
- **WHEN** the user picks `Work` as the list and applies
- **THEN** a is in `Work.md` with s as its subtask, w stays in its place and b is still blocked by a

#### Scenario: Nothing to change
- **GIVEN** all selected tasks have tomorrow's date
- **WHEN** the user clicks "Tomorrow" and applies
- **THEN** nothing changes and there is no new undo step
