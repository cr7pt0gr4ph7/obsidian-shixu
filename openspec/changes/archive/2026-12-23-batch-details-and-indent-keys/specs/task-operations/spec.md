## ADDED Requirements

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
- **THEN** `a` is postponed by a week and batch mode ends

### Requirement: Editing several tasks at once

"Edit details" in the batch bar and in the menu of the selection SHALL open the batch details (see
task-detail "Batch details dialog"). Applying them SHALL change the chosen fields of every selected
task, subtasks included, as the same edit of that one task in its details would: the postponed count
follows each task's own old date, a quick date button follows the rules of the buttons for open
tasks, a start date gives a task without a date its date, a proposed time is dropped with its day,
the first person of a task sets its "since" date to today and removing the last one clears it.
Blockers and people SHALL only change on open tasks. A chosen list SHALL move the tasks with their
subtasks as "Move to" does, with links of tasks they block kept. All changes of one apply SHALL be one
undo step and one entry of the activity log. Afterwards batch mode SHALL end and a notice SHALL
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

### Requirement: Indenting tasks with the keyboard

While the view has focus, Alt+→ SHALL make the selected open top-level task the last subtask of the
open top-level task shown above it in the same card, with the result of a drop on the right half of
that row (see "Making a task a subtask by drag and drop"), whether or not the setting for the right
half is on. The task above SHALL be expanded and the moved task SHALL stay selected. In batch mode the
selected open top-level tasks of one card SHALL become the last subtasks of the task above the
topmost of them, in the order shown, with batch mode and the selection kept; the keys SHALL also work
while the checkbox of a row has the focus. Without a task above, nothing SHALL happen. As with a drop,
only top-level tasks take subtasks: with only subtasks selected nothing SHALL change and a notice
SHALL say so. When the selection spans several cards, or the board shows no rows, a notice SHALL say
so. Each key press SHALL be one undo step; a held key SHALL NOT repeat it. In a text field the keys
SHALL do what they do there, and Tab SHALL keep moving the focus.

#### Scenario: Indent a task
- **GIVEN** the list `Home` contains a with the subtask s, then b and c, and b is selected
- **WHEN** the user presses Alt+→
- **THEN** b is the last subtask of a, a is expanded and b is still selected
- **WHEN** the user undoes once
- **THEN** b is a top-level task after a again

#### Scenario: Into the task above of another list
- **GIVEN** today's card in "My day" shows a of `Home` and below it w of `Work`, which is selected
- **WHEN** the user presses Alt+→
- **THEN** w is a subtask of a in `Home.md` and no longer in `Work.md`

#### Scenario: Nothing above
- **GIVEN** the first task of a card is selected
- **WHEN** the user presses Alt+→
- **THEN** nothing changes and no notice is shown

#### Scenario: Subtasks go no deeper
- **GIVEN** the second subtask of a task is selected
- **WHEN** the user presses Alt+→
- **THEN** nothing changes and the notice "A subtask can't be moved below another subtask" is shown

#### Scenario: Indent a batch selection
- **GIVEN** the list `Home` contains a, b, c, d and batch mode is on with b and d selected
- **WHEN** the user presses Alt+→
- **THEN** b and d are the last subtasks of a, batch mode is on and both are selected
- **WHEN** the user undoes once
- **THEN** `Home.md` lists a, b, c, d again

#### Scenario: Ticked with the checkbox
- **GIVEN** the user ticked b with its checkbox, which has the focus
- **WHEN** the user presses Alt+→
- **THEN** b is a subtask of the task above it

#### Scenario: Selection over two cards
- **GIVEN** batch mode is on with a task of `Home` and a task of `Work` selected in "All"
- **WHEN** the user presses Alt+→
- **THEN** nothing changes and the notice "Select tasks of one card to move them" is shown

#### Scenario: Tab keeps moving the focus
- **GIVEN** a task is selected
- **WHEN** the user presses Tab, or presses Alt+→ in the search box
- **THEN** no task is moved

### Requirement: Unindenting subtasks with the keyboard

Alt+← SHALL make the selected open subtask a top-level task right after the task it belongs to; a
subtask of a subtask SHALL move one level up, right after its parent. On a day card the task SHALL
also get the card's day and a place in its order, as a drop there gives it, with a notice when its
date changes. Outside a move one level up, the sort mode SHALL switch to "Manual" as with a drop. In
batch mode the selected open subtasks of one task SHALL move together, with batch mode and the
selection kept; subtasks of several tasks SHALL stay, with the notice "Select subtasks of one task to
make them top-level tasks". Top-level tasks SHALL NOT change. Each key press SHALL be one undo step;
a held key SHALL NOT repeat it.

#### Scenario: Unindent a subtask
- **GIVEN** the list `Home` contains a with the subtasks s and t, then b, and s is selected
- **WHEN** the user presses Alt+←
- **THEN** `Home.md` lists a with the subtask t, then s, then b, and s is still selected
- **WHEN** the user undoes once
- **THEN** s is the first subtask of a again

#### Scenario: Back after indenting
- **GIVEN** the user made b a subtask of a with Alt+→
- **WHEN** the user presses Alt+←
- **THEN** b is a top-level task right after a again

#### Scenario: On a day card
- **GIVEN** today's card shows a with the undated subtask s, then b, and s is selected
- **WHEN** the user presses Alt+←
- **THEN** s has today's date and is shown between a and b, and a notice names the day

#### Scenario: Nested subtask
- **GIVEN** a has the subtasks s and t, and s has the subtask deep, which is selected
- **WHEN** the user presses Alt+←
- **THEN** deep is a subtask of a, between s and t

#### Scenario: Unindent a batch selection
- **GIVEN** batch mode is on with the subtasks s and u of a selected
- **WHEN** the user presses Alt+←
- **THEN** s and u are top-level tasks right after a and both are still selected
- **WHEN** subtasks of two tasks are selected and the user presses Alt+←
- **THEN** nothing changes and the notice "Select subtasks of one task to make them top-level tasks" is shown

#### Scenario: Top-level task
- **GIVEN** a top-level task is selected
- **WHEN** the user presses Alt+←
- **THEN** nothing changes

## MODIFIED Requirements

### Requirement: Batch actions

In batch mode the user SHALL be able to select several tasks, top-level tasks and subtasks (see
"Batch actions on subtasks"), and apply one action to all of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Today" and
"Tomorrow" (reschedule; completed and failed tasks: see task-rows "Completion date from the task menu"), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped), "Edit details" (see "Editing several tasks at once") and "Delete". The actions SHALL apply only to the selected tasks the current
board shows (see "Batch selection per view" in task-rows); while no such task is selected, every action SHALL be
disabled. After the action, batch mode SHALL end and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow and batch mode ends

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
- **THEN** the three tasks are removed, the notice reads "Deleted 3 tasks" and batch mode ends

#### Scenario: One undo step
- **GIVEN** the user moved three tasks to today with a batch action
- **WHEN** the user undoes once
- **THEN** all three tasks have their previous dates again
