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
| `view-switch-layout` | Switch to the next layout |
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
| `new-task-from-template` | New task from template… |
| `open-template` | Open template… |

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

#### Scenario: Template commands
- **WHEN** the user opens the command palette and types `template`
- **THEN** "New task from template…" and "Open template…" are offered

### Requirement: View commands

While the Quiet Tasks view is the active tab, these commands SHALL act like the control named:
"New task in current section" like the header's `+` button; "Toggle hide completed" like the "Hide
completed" toggle; "Toggle batch mode" like the "Batch" button; "Switch to the next
layout" like a click on the layout switch of "All", lists, "My day" and "My week"; "Undo last change" like the "Undo" button; "Toggle
sidebar" as sidebar "Hiding the sidebar" describes. A command whose control the shown section does
not have SHALL NOT be available: "Toggle hide completed" in "My month", "Memos", "Goals", "Statistics",
"Recently deleted" and "Activity", "Toggle batch mode" in these sections, in "Schedule" and in the board layout of "My day"
and "My week", "Switch between list and
board layout" outside "All", "My day" and "My week", and "Undo last change" while there is nothing to undo.

#### Scenario: New task with section defaults
- **GIVEN** the Quiet Tasks view is the active tab and shows "My day"
- **WHEN** the user runs "New task in current section"
- **THEN** "New task" opens with today's date

#### Scenario: Toggle hide completed
- **GIVEN** "All" is shown with "Hide completed" on
- **WHEN** the user runs "Toggle hide completed"
- **THEN** completed tasks are shown in "All" and "Hide completed" is off after a restart

#### Scenario: Toggle batch mode
- **GIVEN** "All" is shown
- **WHEN** the user runs "Toggle batch mode"
- **THEN** rows show checkboxes
- **WHEN** the user runs "Toggle batch mode" again
- **THEN** batch mode ends and the selection is cleared

#### Scenario: Switch layout
- **GIVEN** "All" is shown in the list layout
- **WHEN** the user runs "Switch to the next layout"
- **THEN** the kanban layout is shown

#### Scenario: Switch layout in My week
- **GIVEN** "My week" is shown in the list layout
- **WHEN** the user runs "Switch to the next layout"
- **THEN** the timeline is shown (see planning-boards "Planning board layouts")

#### Scenario: Undo
- **GIVEN** the user just deleted the task `Pay rent`
- **WHEN** the user runs "Undo last change"
- **THEN** `Pay rent` is restored

#### Scenario: Recently deleted and Activity
- **GIVEN** "Recently deleted" or "Activity" is shown
- **THEN** the command palette offers none of "Toggle hide completed", "Toggle batch mode" and "Paste tasks"

#### Scenario: Controls the section lacks
- **GIVEN** "Statistics" is shown and nothing can be undone
- **THEN** the command palette offers none of "Toggle hide completed", "Toggle batch mode", "Switch to the next layout" and "Undo last change"
- **AND** it offers "Next section" and "Toggle sidebar"
