## MODIFIED Requirements

### Requirement: Commands and their ids

The plugin SHALL register the commands below under these ids and SHALL NOT give any command a
default hotkey. The ids of all the plugin's commands, including those that open the view, SHALL
stay the same in later versions, so that hotkeys and other plugins that refer to a command keep
working.

| Id | Name |
| --- | --- |
| `open` | Open task panel |
| `open-today-panel` | Open Today panel |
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
| `open-waiting` | Open Waiting for |
| `open-goals` | Open Goals |
| `open-recently-deleted` | Open recently deleted |
| `open-activity` | Open activity |
| `open-what-now` | What now? |
| `quick-add` | Quick add task |
| `update-list-figures` | Update list figures |
| `create-list-dashboard` | Create list dashboard |
| `capture-selection` | Add to Quiet Tasks |
| `capture-note` | Add task about this note |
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
| `task-indent` | Indent selected task |
| `task-unindent` | Unindent selected task |
| `task-cut` | Cut selected tasks |
| `task-copy` | Copy selected tasks |
| `view-paste` | Paste tasks |
| `task-start-focus` | Start focus on selected task |
| `focus-pause` | Pause or resume focus |
| `focus-stop` | Stop focus |
| `focus-last` | Start focus on last task |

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
- **AND**, with a note open in the editor, "Quiet Tasks: 添加到 Quiet Tasks" and "Quiet Tasks: 为此笔记新建事项"

#### Scenario: What now command
- **GIVEN** a note is the active tab
- **WHEN** the user runs "Quiet Tasks: What now?"
- **THEN** the Quiet Tasks view becomes the active tab and shows the "What now?" screen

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
"Copy selected tasks" SHALL do what "Cut" and "Copy" in the task menu do (see task-clipboard
"Clipboard controls"), for the selected task or the ticked tasks. "Paste tasks" SHALL paste as the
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
- **THEN** the clipboard holds the lines of a and b and batch mode ends

#### Scenario: Paste with nothing selected
- **GIVEN** the list `Home` is shown, no task is selected and the clipboard holds `- [ ] x`
- **WHEN** the user runs "Paste tasks"
- **THEN** `Home.md` gets the task x

#### Scenario: Not offered in Recurring
- **GIVEN** "Recurring" is shown and a top-level task is selected
- **THEN** the command palette offers neither "Move selected task up" nor "Paste tasks", and offers "Copy selected tasks"
