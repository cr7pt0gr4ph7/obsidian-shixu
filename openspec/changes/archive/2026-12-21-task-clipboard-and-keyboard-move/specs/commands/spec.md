## ADDED Requirements

### Requirement: Clipboard and keyboard move commands

The plugin SHALL offer the commands "Move selected task up", "Move selected task down", "Cut
selected tasks", "Copy selected tasks" and "Paste tasks". The move commands SHALL do what a fresh
press of Alt+↑ and Alt+↓ does (see task-operations "Moving tasks with the keyboard" and matrix-board
"Changing priority with the keyboard"), for the selected task or, in batch mode, for the ticked
tasks, with batch mode kept. They SHALL be available for an open selected task on boards where the
keys move it (a subtask on every board), and in batch mode on boards where the keys move tasks; not
in "Recurring", "My month" and "Schedule" except for a selected subtask. "Cut selected tasks" and
"Copy selected tasks" SHALL do what "Cut" and "Copy" in the task menu do (see task-clipboard
"Clipboard controls"), for the selected task or the ticked tasks. "Paste tasks" SHALL paste as the
paste key does (see task-clipboard "Paste target"), reading the clipboard as a menu entry does, and
SHALL be available on boards where tasks can be pasted, also with no task selected.

#### Scenario: Move down by command
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c and a is selected
- **WHEN** the user runs "Move selected task down"
- **THEN** `Home.md` lists b, a, c and a is still selected

#### Scenario: Cut and paste by command
- **GIVEN** the task a of `Work` is selected
- **WHEN** the user runs "Cut selected tasks", selects the task b of `Home` and runs "Paste tasks"
- **THEN** a is no longer in `Work.md` and `Home.md` lists b, a

#### Scenario: Copy the ticked tasks
- **GIVEN** batch mode is on with a and b ticked
- **WHEN** the user runs "Copy selected tasks"
- **THEN** the clipboard holds the lines of a and b and batch mode ends

#### Scenario: Paste with nothing selected
- **GIVEN** the list `Home` is shown, no task is selected and the clipboard holds `- [ ] x`
- **WHEN** the user runs "Paste tasks"
- **THEN** `Home.md` gets the task x

#### Scenario: Not offered in Recurring
- **GIVEN** "Recurring" is shown and a top-level task is selected
- **THEN** the command palette offers neither "Move selected task up" nor "Paste tasks", and offers "Copy selected tasks"

## MODIFIED Requirements

### Requirement: Commands and their ids

The plugin SHALL register the commands below under these ids and SHALL NOT give any command a
default hotkey. The ids of all the plugin's commands, including those that open the view, SHALL
stay the same in later versions, so that hotkeys and other plugins that refer to a command keep
working.

| Id | Name |
| --- | --- |
| `open` | Open task panel |
| `open-day` | Open My day |
| `open-list` | Open All tasks |
| `open-quadrant` | Open Eisenhower matrix |
| `open-week` | Open My week |
| `open-month` | Open My month |
| `open-schedule` | Open schedule timeline |
| `open-stats` | Open statistics & review |
| `open-unscheduled` | Open Unscheduled |
| `open-recurring` | Open Recurring |
| `open-memos` | Open Memos |
| `quick-add` | Quick add task |
| `search-tasks` | Search tasks |
| `copy-daily-report` | Copy daily report |
| `report-copy-weekly` | Copy weekly report |
| `report-copy-monthly` | Copy monthly report |
| `view-new-task` | New task in current section |
| `view-next-section` | Next section |
| `view-previous-section` | Previous section |
| `view-toggle-sidebar` | Toggle sidebar |
| `view-toggle-hide-completed` | Toggle hide completed |
| `view-toggle-batch-mode` | Toggle batch mode |
| `view-switch-layout` | Switch between list and board layout |
| `view-undo` | Undo last change |
| `task-toggle-complete` | Complete or reopen selected task |
| `task-mark-failed` | Mark selected task failed |
| `task-move-to-today` | Move selected task to today |
| `task-move-to-tomorrow` | Move selected task to tomorrow |
| `task-postpone-one-week` | Postpone selected task one week |
| `task-toggle-shelved` | Shelve or unshelve selected task |
| `task-toggle-important` | Toggle important on selected task |
| `task-toggle-urgent` | Toggle urgent on selected task |
| `task-move-to-list` | Move selected task to list… |
| `task-delete` | Delete selected task |
| `task-open-in-file` | Open selected task in its file |
| `task-move-up` | Move selected task up |
| `task-move-down` | Move selected task down |
| `task-cut` | Cut selected tasks |
| `task-copy` | Copy selected tasks |
| `view-paste` | Paste tasks |

#### Scenario: Commands in the palette
- **GIVEN** the Quiet Tasks view is the active tab and a task is shown in the detail drawer
- **WHEN** the user opens the command palette and types `Quiet Tasks`
- **THEN** the palette offers "Quiet Tasks: Complete or reopen selected task" and "Quiet Tasks: Next section" among the plugin's commands

#### Scenario: No default hotkeys
- **GIVEN** a new installation
- **WHEN** the user opens Obsidian's Hotkeys settings and filters by `Quiet Tasks`
- **THEN** every command of the plugin is listed without a hotkey

#### Scenario: A bound hotkey survives an update
- **GIVEN** the user bound Alt+T to "Quiet Tasks: Move selected task to tomorrow"
- **WHEN** the plugin is updated to a later version
- **THEN** Alt+T still moves the selected task to tomorrow

#### Scenario: Chinese names
- **GIVEN** the interface is Chinese
- **THEN** the command palette offers "Quiet Tasks: 下一个视图" and "Quiet Tasks: 完成或重新打开所选事项"

### Requirement: Task commands in batch mode

In batch mode with at least one task ticked, "Complete or reopen selected task", "Move selected
task to today", "Move selected task to tomorrow", "Postpone selected task one week", "Shelve or
unshelve selected task" (in "My day" and "My week"), "Move selected task to list…" and "Delete
selected task" SHALL be available and SHALL act on all ticked tasks like the batch bar's actions
(see task-operations "Batch actions"): as one undo step, with a notice of how many tasks were
changed, and ending batch mode. "Complete or reopen" SHALL complete the open ticked tasks and leave
the others; "Shelve or unshelve" SHALL shelve the ticked tasks unless all of them are shelved, and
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
