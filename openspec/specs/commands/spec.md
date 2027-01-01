# commands Specification

## Purpose

The commands the plugin adds to Obsidian's command palette besides those that open the view (see
main-view "Opening the view"): when each is available, what it does, and which ids they have, so
that users can bind hotkeys and other plugins can run them.

## Requirements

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
| `refresh-calendars` | Refresh calendars |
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

### Requirement: Command availability

The commands whose id starts with `open`, and "Quick add task", "New task from template…", "Search
tasks", "Refresh calendars" and the report commands SHALL be available everywhere in Obsidian, and so SHALL "Update list figures" and "Create list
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

### Requirement: Search tasks command

"Search tasks" SHALL open the Quiet Tasks view as the section commands do and focus the header's search
box with its text selected; in the phone layout it SHALL open the search first. The shown section
SHALL stay, except in "Memos", "Goals", "Statistics", "Recently deleted" and "Activity", which have no task search: there the view SHALL
switch to "All".

#### Scenario: Search from a note
- **GIVEN** a note is the active tab and the Quiet Tasks view is open on "All" in a background tab
- **WHEN** the user runs "Search tasks"
- **THEN** the Quiet Tasks view becomes the active tab, still shows "All", and the search box has the focus

#### Scenario: View not open
- **GIVEN** no Quiet Tasks view is open and "Default view" is "My day"
- **WHEN** the user runs "Search tasks"
- **THEN** the view opens on "My day" with the focus in the search box

#### Scenario: In Recently deleted
- **GIVEN** the Quiet Tasks view shows "Recently deleted", whose search box looks through the deleted tasks
- **WHEN** the user runs "Search tasks"
- **THEN** the view shows "All" with the focus in the search box

#### Scenario: In Statistics
- **GIVEN** the Quiet Tasks view shows "Statistics", which has no search box
- **WHEN** the user runs "Search tasks"
- **THEN** the view shows "All" with the focus in the search box

### Requirement: Report commands

"Copy weekly report" SHALL copy the weekly report of the current week and "Copy monthly report" the
monthly report of the current month to the clipboard, from anywhere in Obsidian, with the same
notices as the report buttons (see statistics-and-reports).

#### Scenario: Weekly report from a note
- **GIVEN** today is Friday 2026-12-18 and a note is the active tab
- **WHEN** the user runs "Copy weekly report"
- **THEN** the clipboard holds the report headed `## Weekly report · 2026-12-14 ~ 2026-12-20` and the notice "Weekly report copied to clipboard" is shown

#### Scenario: Monthly report of the current month
- **GIVEN** today is 2026-12-18 and "My month" shows November 2026
- **WHEN** the user runs "Copy monthly report"
- **THEN** the clipboard holds the report headed `## Monthly report · Dec 2026`

#### Scenario: View never opened
- **GIVEN** Obsidian was just started and the Quiet Tasks view was not opened
- **WHEN** the user runs "Copy weekly report"
- **THEN** the lists are loaded first and the report lists this week's completed tasks

### Requirement: View commands

While the Quiet Tasks view is the active tab, these commands SHALL act like the control named:
"New task in current section" like the header's `+` button; "Toggle hide completed" like the "Hide
completed" toggle; "Toggle batch mode" like the "Batch" button; "Switch to the next
layout" like a click on the layout switch of "All", lists, "My day" and "My week"; "Undo last change" like the "Undo" button; "Toggle
sidebar" as sidebar "Hiding the sidebar" describes. A command whose control the shown section does
not have SHALL NOT be available: "Toggle hide completed" in "My month", "Memos", "Goals", "Statistics",
"Recently deleted" and "Activity", "Toggle batch mode" in these sections except "My month" and in the board layout of "My day"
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

### Requirement: Section cycling

"Next section" and "Previous section" SHALL show the section after or before the shown one in the
sidebar's order ("All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for", "Memos", "My day", "My
week", "My month", "Statistics", "Goals"), wrapping around at the ends. From a single list's section, "Next
section" SHALL show "All" and "Previous section" SHALL show "Goals". Pending edits SHALL be
saved as when a section is chosen in the sidebar.

#### Scenario: Next section
- **GIVEN** "Matrix" is shown
- **WHEN** the user runs "Next section"
- **THEN** "Schedule" is shown

#### Scenario: Wrap around
- **GIVEN** "Goals" is shown
- **WHEN** the user runs "Next section"
- **THEN** "All" is shown
- **WHEN** the user runs "Previous section"
- **THEN** "Goals" is shown

#### Scenario: From a list
- **GIVEN** the section of the list `Home` is shown
- **WHEN** the user runs "Next section"
- **THEN** "All" is shown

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

While the batch details are open (see task-detail "Batch details panel"), no command whose id starts with `task-` SHALL be
available, nor "Undo last change" and "Paste tasks", so none changes the tasks under changes that are not applied yet.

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

#### Scenario: Batch details open
- **GIVEN** batch mode is on, two tasks are ticked, a change can be undone and the batch details are open
- **THEN** the command palette offers no command that names the selected task, and neither "Undo last change" nor "Paste tasks"
- **WHEN** the user presses the hotkey bound to "Delete selected task"
- **THEN** no task is deleted and the batch details stay open
- **WHEN** the user closes the batch details
- **THEN** these commands are offered again

#### Scenario: Duplicate the ticked tasks
- **GIVEN** batch mode is on in the list `a`, `b`, `c` with a and c ticked
- **WHEN** the user runs "Duplicate selected task"
- **THEN** the list reads a, a, b, c, c, batch mode stays on and the notice reads "Duplicated 2 tasks"
- **WHEN** the user runs "Undo last change"
- **THEN** the list reads a, b, c

### Requirement: List picker

"Move selected task to list…" and "Move to list…" in the task menu (see task-rows "Task menu") SHALL
open a picker with a search field that lists the lists in the sidebar's order, without the list of
the selected task (in batch mode: all lists; from the menu of a batch selection only those that do
not already hold every selected task). The empty search field SHALL show "Enter list name". Typing SHALL
narrow the lists by name; choosing one SHALL move the task or the ticked tasks to the end of that
list (see task-operations "Moving tasks between lists"); Escape SHALL close the picker without
moving anything.

#### Scenario: Pick a list
- **GIVEN** the lists `Inbox`, `Work` and `Home`, and the task `Call Anna` in `Inbox` is selected
- **WHEN** the user runs "Move selected task to list…", types `ho` and presses Enter
- **THEN** `Call Anna` is the last task of `Home` and the detail drawer still shows it

#### Scenario: Own list is not offered
- **GIVEN** the lists `Inbox`, `Work` and `Home`, and a task in `Inbox` is selected
- **WHEN** the user runs "Move selected task to list…"
- **THEN** the picker lists `Work` and `Home`

#### Scenario: Cancel
- **WHEN** the user opens the picker and presses Escape
- **THEN** the task stays in its list

### Requirement: New list from the list picker

When it moves tasks, the list picker SHALL show a line below the lists that names the task being moved
("Moving task Call Anna"), or for a batch selection tells the number of tasks ("Moving 2 tasks"),
followed by "shift ↵ to create a new list". Shift+Enter SHALL close the picker, create a list named
like the typed text and move the tasks there, also when existing lists match the text; with nothing typed it
SHALL ask for the name first. If a list of that name exists (ignoring case), the tasks SHALL move there
when the picker offers it; otherwise nothing SHALL be moved and a notice SHALL say that the list exists.

#### Scenario: Move to a new list
- **GIVEN** the lists `Inbox`, `Work` and `Home`, and the task `Call Anna` in `Inbox` is selected
- **WHEN** the user runs "Move selected task to list…", types `Ho` and presses Shift+Enter
- **THEN** the list `Ho` is created with `Call Anna` in it, and a notice reads `Created "Ho"`

#### Scenario: Nothing typed
- **WHEN** the user presses Shift+Enter in the picker with nothing typed, and enters `Calls` in the "New list" dialog
- **THEN** the list `Calls` is created and the task is moved there

#### Scenario: Name of an existing list
- **GIVEN** the lists `Inbox` and `Home`, and a task in `Inbox`
- **WHEN** the user types `inbox` in the picker and presses Shift+Enter
- **THEN** the task stays where it is and a notice says that the list exists
- **WHEN** the user types `home` instead
- **THEN** the task moves to `Home` and no list is created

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
