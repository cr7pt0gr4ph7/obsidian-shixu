## MODIFIED Requirements

### Requirement: Task commands in batch mode

In batch mode with at least one task ticked, "Complete or reopen selected task", "Move selected
task to today", "Move selected task to tomorrow", "Postpone selected task one week", "Shelve or
unshelve selected task" (in "My day" and "My week"), "Move selected task to list…" and "Delete
selected task" SHALL be available and SHALL act on all ticked tasks like the batch bar's actions
(see task-operations "Batch actions"): as one undo step, with a notice of how many tasks were
changed, and keeping batch mode and the selection. "Move selected task to tomorrow" and "Postpone selected task one
week" SHALL need an open ticked task (see task-rows "Completion date from the task menu").
"Complete or reopen" SHALL complete the open ticked tasks and leave the others; "Shelve or unshelve" SHALL shelve the ticked tasks unless all of them are shelved, and
then unshelve them. "Move selected task up" and "down", "Cut selected tasks" and "Copy selected
tasks" SHALL also act on the ticked tasks (see "Clipboard and keyboard move commands"). The other task commands SHALL NOT be available in batch mode, and none while
no task is ticked.

#### Scenario: Complete the ticked tasks
- **GIVEN** batch mode is on in "All" and the open tasks `A` and `B` and the completed task `C` are ticked
- **WHEN** the user runs "Complete or reopen selected task"
- **THEN** `A` and `B` are completed, `C` stays completed, batch mode stays on and a notice reports 2 tasks

#### Scenario: Postpone the ticked tasks
- **GIVEN** today is 2026-12-05, batch mode is on and two tasks are ticked
- **WHEN** the user runs "Postpone selected task one week"
- **THEN** both tasks are dated 2026-12-12
- **WHEN** the user runs "Undo last change"
- **THEN** both tasks have their previous dates

#### Scenario: Move the ticked tasks
- **GIVEN** batch mode is on and `A` in `Inbox` and `B` in `Work` are ticked
- **WHEN** the user runs "Move selected task to list…" and chooses `Work`
- **THEN** `A` is in `Work`, `B` is unchanged and the notice reports 1 task

#### Scenario: Delete the ticked tasks
- **GIVEN** batch mode is on and three tasks are ticked
- **WHEN** the user runs "Delete selected task"
- **THEN** the three tasks are deleted as one undo step

#### Scenario: Commands without a batch form
- **GIVEN** batch mode is on and two tasks are ticked
- **THEN** the command palette offers none of "Mark selected task failed", "Toggle important on selected task", "Toggle urgent on selected task" and "Open selected task in its file"

#### Scenario: Nothing ticked
- **GIVEN** batch mode is on and no task is ticked
- **THEN** the command palette offers no command that names the selected task

### Requirement: Clipboard and keyboard move commands

The plugin SHALL offer the commands "Move selected task up", "Move selected task down",
"Indent selected task", "Unindent selected task", "Cut selected tasks", "Copy selected tasks" and "Paste tasks". The move commands SHALL do what a fresh
press of Alt+↑ and Alt+↓ does (see task-operations "Moving tasks with the keyboard" and matrix-board
"Changing priority with the keyboard"), for the selected task or, in batch mode, for the ticked
tasks, with batch mode kept. They SHALL be available for an open selected task on boards where the
keys move it (a subtask on every board), and in batch mode on boards where the keys move tasks; not
in "Recurring", "My month", "Schedule", "Waiting for", "Goals" and the board layout of "My day" and "My week" except for a selected subtask. "Indent selected task" and "Unindent selected task" SHALL do what
Alt+→ and Alt+← do (see task-operations "Indenting tasks with the keyboard" and "Unindenting subtasks
with the keyboard"); the first SHALL be available for an open top-level task shown as a row, the second for an
open subtask, and in batch mode when such a task is ticked. "Cut selected tasks" and
"Copy selected tasks" SHALL do what the cut and copy keys do (see task-clipboard
"Cutting tasks" and "Copying tasks"), for the selected task or the ticked tasks. "Paste tasks" SHALL paste as the
paste key does (see task-clipboard "Paste target"), reading the clipboard as a menu entry does, and
SHALL be available on boards where tasks can be pasted, also with no task selected.

#### Scenario: Move down by command
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c and a is selected
- **WHEN** the user runs "Move selected task down"
- **THEN** `Home.md` lists b, a, c and a is still selected

#### Scenario: Indent and unindent by command
- **GIVEN** the list `Home` contains a and b, and b is selected
- **THEN** "Unindent selected task" is not offered
- **WHEN** the user runs "Indent selected task"
- **THEN** b is a subtask of a and "Indent selected task" is no longer offered
- **WHEN** the user runs "Unindent selected task"
- **THEN** `Home.md` lists a, b again

#### Scenario: Cut and paste by command
- **GIVEN** the task a of `Work` is selected
- **WHEN** the user runs "Cut selected tasks", selects the task b of `Home` and runs "Paste tasks"
- **THEN** a is no longer in `Work.md` and `Home.md` lists b, a

#### Scenario: Copy the ticked tasks
- **GIVEN** batch mode is on with a and b ticked
- **WHEN** the user runs "Copy selected tasks"
- **THEN** the clipboard holds the lines of a and b and batch mode stays on

#### Scenario: Paste with nothing selected
- **GIVEN** the list `Home` is shown, no task is selected and the clipboard holds `- [ ] x`
- **WHEN** the user runs "Paste tasks"
- **THEN** `Home.md` gets the task x

#### Scenario: Not offered in Recurring
- **GIVEN** "Recurring" is shown and a top-level task is selected
- **THEN** the command palette offers neither "Move selected task up" nor "Paste tasks", and offers "Copy selected tasks"
