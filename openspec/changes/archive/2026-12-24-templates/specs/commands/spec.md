## ADDED Requirements

### Requirement: New task from template command

"New task from template…" SHALL open a picker with a search field that lists the task templates by
name; choosing one SHALL open the "New task" dialog with that template applied (see new-task-dialog
"Templates in the dialog"), as "Quick add task" opens it, also while the view is not open. Escape
SHALL close the picker without opening the dialog. Without any task template, a notice SHALL say
there are no task templates yet.

#### Scenario: Pick a template from the command
- **GIVEN** the task templates `Packing` and `Trip`, and the view is not open
- **WHEN** the user runs "New task from template…", types `tr` and presses Enter
- **THEN** the "New task" dialog opens with the title and subtasks of `Trip`

#### Scenario: Cancel the template picker
- **WHEN** the user runs "New task from template…" and presses Escape
- **THEN** no dialog opens and nothing is created

#### Scenario: No task templates
- **GIVEN** there is no task template
- **WHEN** the user runs "New task from template…"
- **THEN** a notice says there are no task templates yet

## MODIFIED Requirements

### Requirement: Command availability

The commands whose id starts with `open`, and "Quick add task", "New task from template…", "Search
tasks" and the report commands SHALL be available everywhere in Obsidian, and so SHALL "Update list figures" and "Create list
dashboard" while the setting "Write list figures to frontmatter" is on (see list-figures "Figures in
all lists" and "List dashboard"). The commands whose id starts with `view-` SHALL
be available only while the Quiet Tasks view is the active tab; those whose id starts with `task-` only
while the Quiet Tasks view is the active tab and a task is selected, that is, shown in the detail drawer
(for batch mode see "Task commands in batch mode"). "Add to Quiet Tasks" SHALL be available while a Markdown file outside the task folder is the active tab in
the editor (source mode or live preview), and "Add task about this note" while a Markdown file outside
the task folder is the active tab (see task-capture "Not offered in list files"). The commands whose id starts with `focus-` SHALL be
available everywhere in Obsidian while the focus timer has something for them to act on (see focus-timer
"Pausing and stopping" and "Breaks"). A command that is not available SHALL NOT be
offered in the command palette and its hotkey SHALL do nothing in the plugin. The view's fixed keys
(see main-view "Keyboard shortcuts" and "Escape key") SHALL keep working whether or not the user
bound hotkeys to commands.

#### Scenario: Task command without a selected task
- **GIVEN** the Quiet Tasks view is the active tab and no task is selected
- **WHEN** the user opens the command palette
- **THEN** "Quiet Tasks: Delete selected task" is not offered and "Quiet Tasks: Next section" is

#### Scenario: View command in a note
- **GIVEN** the Quiet Tasks view is open in a background tab with a task selected, and a note is the active tab
- **WHEN** the user presses the hotkey bound to "Move selected task to tomorrow"
- **THEN** the task is not changed

#### Scenario: Available from the command palette
- **GIVEN** the Quiet Tasks view is the active tab and a task is selected
- **WHEN** the user opens the command palette and runs "Quiet Tasks: Toggle important on selected task"
- **THEN** the selected task's important flag changes

#### Scenario: Fixed keys keep working
- **GIVEN** the user bound Alt+N to "New task in current section" and the view has focus
- **WHEN** the user presses `N`
- **THEN** "New task" opens
- **WHEN** the user closes the dialog and presses Alt+N
- **THEN** "New task" opens again

#### Scenario: Hotkey while typing in the drawer
- **GIVEN** the user is typing `call back` in the selected task's note and has bound Alt+T to "Move selected task to tomorrow"
- **WHEN** the user presses Alt+T
- **THEN** the note `call back` is saved and the task's date becomes tomorrow

#### Scenario: Capture commands in a note
- **GIVEN** the note `Meeting notes.md` is open in live preview and is the active tab
- **WHEN** the user opens the command palette and types `Quiet Tasks`
- **THEN** "Quiet Tasks: Add to Quiet Tasks" and "Quiet Tasks: Add task about this note" are offered

#### Scenario: Capture commands in the reading view
- **GIVEN** the note `Meeting notes.md` is shown in the reading view
- **THEN** "Quiet Tasks: Add task about this note" is offered and "Quiet Tasks: Add to Quiet Tasks" is not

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
