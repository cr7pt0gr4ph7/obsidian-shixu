## MODIFIED Requirements

### Requirement: Selected task commands

With one task selected and batch mode off, each task command SHALL do what the entry of the task
menu does (see task-rows "Task menu"), after saving the detail drawer's pending edits, and as one
undo step: "Complete or reopen selected task" completes an open task and reopens a completed or
failed one; "Mark selected task failed" (open tasks only) marks it failed; "Move selected task to
today" sets its date, or the completion date of a completed or failed task; "Move selected task to
tomorrow" and "Postpone selected task one week" (open tasks only) set its date to tomorrow and to one
week from today (see task-rows "Completion date from the task menu"); "Shelve or unshelve selected task" (top-level tasks in "My day" and "My week" only)
puts it on the shelf or takes it off; "Toggle important" and "Toggle urgent" change the flag;
"Delete selected task" deletes it without asking, and closes the drawer; "Open selected task in its
file" opens the list file at the task's line (see task-operations "Locating a task in its file");
"Move selected task to list…" (only with more than one list) opens the list picker (see "List
picker"). A command that does not apply to the selected task SHALL NOT be available.

#### Scenario: Complete and reopen
- **GIVEN** the open task `Pay rent` is selected
- **WHEN** the user runs "Complete or reopen selected task"
- **THEN** `Pay rent` is completed
- **WHEN** the user runs the command again
- **THEN** `Pay rent` is open again

#### Scenario: Move to tomorrow
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-05 is selected
- **WHEN** the user runs "Move selected task to tomorrow"
- **THEN** the task's date becomes 2026-12-06 and its postponed count is 1

#### Scenario: Postpone one week
- **GIVEN** today is 2026-12-05 and a task is selected
- **WHEN** the user runs "Postpone selected task one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Date commands on a completed task
- **GIVEN** today is 2026-12-05 and the task `- [x] a ✅ 2026-12-01` is selected
- **WHEN** the user runs "Move selected task to today"
- **THEN** the task's completion date becomes 2026-12-05
- **THEN** the command palette offers neither "Move selected task to tomorrow" nor "Postpone selected task one week"

#### Scenario: Toggle important and urgent
- **GIVEN** the selected task is `- [ ] Call Anna`
- **WHEN** the user runs "Toggle important on selected task" and "Toggle urgent on selected task"
- **THEN** the task is important and urgent, and the detail drawer shows both
- **WHEN** the user runs "Toggle urgent on selected task" again
- **THEN** the task is important only

#### Scenario: Mark failed only for open tasks
- **GIVEN** a completed task is selected
- **THEN** the command palette does not offer "Mark selected task failed" and offers "Complete or reopen selected task"

#### Scenario: Shelve in My day
- **GIVEN** "My day" is shown and a top-level task dated today is selected
- **WHEN** the user runs "Shelve or unshelve selected task"
- **THEN** the task is on the shelf and keeps its date
- **WHEN** the user selects it on the shelf and runs the command again
- **THEN** the task is off the shelf

#### Scenario: Shelve not offered elsewhere
- **GIVEN** "All" is shown and a task is selected
- **THEN** the command palette does not offer "Shelve or unshelve selected task"

#### Scenario: Delete and undo
- **GIVEN** the task `Pay rent` with two subtasks is selected
- **WHEN** the user runs "Delete selected task"
- **THEN** the task and its subtasks are removed from the list file and the detail drawer closes
- **WHEN** the user runs "Undo last change"
- **THEN** the task and its subtasks are back

#### Scenario: Open in file
- **GIVEN** a subtask is selected
- **WHEN** the user runs "Open selected task in its file"
- **THEN** the list file opens with the cursor on the subtask's line

#### Scenario: Only one list
- **GIVEN** the vault has only the list `Inbox` and a task is selected
- **THEN** the command palette does not offer "Move selected task to list…"

### Requirement: Task commands in batch mode

In batch mode with at least one task ticked, "Complete or reopen selected task", "Move selected
task to today", "Move selected task to tomorrow", "Postpone selected task one week", "Shelve or
unshelve selected task" (in "My day" and "My week"), "Move selected task to list…" and "Delete
selected task" SHALL be available and SHALL act on all ticked tasks like the batch bar's actions
(see task-operations "Batch actions"): as one undo step, with a notice of how many tasks were
changed, and ending batch mode. "Move selected task to tomorrow" and "Postpone selected task one
week" SHALL need an open ticked task (see task-rows "Completion date from the task menu").
"Complete or reopen" SHALL complete the open ticked tasks and leave the others; "Shelve or unshelve" SHALL shelve the ticked tasks unless all of them are shelved, and
then unshelve them. "Move selected task up" and "down", "Cut selected tasks" and "Copy selected
tasks" SHALL also act on the ticked tasks (see "Clipboard and keyboard move commands"). The other task commands SHALL NOT be available in batch mode, and none while
no task is ticked.

#### Scenario: Complete the ticked tasks
- **GIVEN** batch mode is on in "All" and the open tasks `A` and `B` and the completed task `C` are ticked
- **WHEN** the user runs "Complete or reopen selected task"
- **THEN** `A` and `B` are completed, `C` stays completed, batch mode ends and a notice reports 2 tasks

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
