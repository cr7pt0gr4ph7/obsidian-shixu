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
| `task-duplicate` | Duplicate selected task |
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

### Requirement: Selected task commands

With one task selected and batch mode off, each task command SHALL do what the entry of the task
menu does (see task-rows "Task menu"), after saving the detail drawer's pending edits, and as one
undo step: "Complete or reopen selected task" completes an open task and reopens a completed or
failed one; "Mark selected task failed" (open tasks only) marks it failed; "Move selected task to
today" sets its date, or the completion date of a completed or failed task; "Move selected task to
tomorrow" and "Postpone selected task one week" (open tasks only) set its date to tomorrow and to one
week from today (see task-rows "Completion date from the task menu"); "Shelve or unshelve selected task" (top-level tasks in "My day" and "My week" only)
puts it on the shelf or takes it off; "Toggle important" and "Toggle urgent" change the flag;
"Duplicate selected task" inserts an open copy right after it (see task-operations "Duplicating tasks") and keeps
the task selected; "Delete selected task" deletes it without asking, and closes the drawer; "Open selected task in its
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

#### Scenario: Duplicate by command
- **GIVEN** the list `Home` with `- [ ] a 📅 2026-12-08` and `- [ ] b`, and a selected
- **WHEN** the user runs "Duplicate selected task"
- **THEN** `Home.md` lists a, a, b, the first a is still selected and a notice reads "Task duplicated"

### Requirement: Task commands in batch mode

In batch mode with at least one task ticked, "Complete or reopen selected task", "Move selected
task to today", "Move selected task to tomorrow", "Postpone selected task one week", "Shelve or
unshelve selected task" (in "My day" and "My week"), "Move selected task to list…", "Duplicate selected task" and "Delete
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

#### Scenario: Duplicate the ticked tasks
- **GIVEN** batch mode is on in the list `a`, `b`, `c` with a and c ticked
- **WHEN** the user runs "Duplicate selected task"
- **THEN** the list reads a, a, b, c, c, batch mode stays on and the notice reads "Duplicated 2 tasks"
- **WHEN** the user runs "Undo last change"
- **THEN** the list reads a, b, c
