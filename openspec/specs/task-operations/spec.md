# task-operations Specification

## Purpose

Defines what happens to tasks and their list files when the user adds, edits, completes, fails,
reschedules, moves, reorders or deletes tasks, including the postponed counter, automatic
postponing of overdue tasks, batch actions and undo.

## Requirements

### Requirement: Adding a task

Adding a task SHALL parse the entered text with quick-add parsing, append the new open task to the
end of the chosen list (or to the subtasks of a parent task) and save the list. Values recognized
in the text SHALL take precedence over the values given by the dialog or the context; tags from
both SHALL be combined. If a start date later than the date is given, the two SHALL be swapped.

#### Scenario: Parsed values win
- **GIVEN** today is 2026-12-05
- **WHEN** the user adds `Call Anna tomorrow` with the dialog's date set to 2026-12-10
- **THEN** the task `Call Anna` is saved with the date 2026-12-06

#### Scenario: Start after date
- **WHEN** a task is added with start date 2026-12-10 and date 2026-12-08
- **THEN** it is saved with `🛫 2026-12-08 📅 2026-12-10`

### Requirement: Editing a task

Changing a task's title, note, dates, time, repeat rule, priority or tags SHALL save the list file.
An empty title SHALL be ignored and the old title kept.

#### Scenario: Empty title
- **WHEN** the user clears a task's title and leaves the field
- **THEN** the task keeps its previous title

### Requirement: Completing, failing and reopening

Completing an open task SHALL set its status to `[x]` and its completion date to today. Marking an
open task as failed SHALL set its status to `[-]` and its failure date to today. Toggling a
completed or failed task SHALL reopen it and remove the completion date.

#### Scenario: Complete a task
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [ ] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

#### Scenario: Reopen a failed task
- **WHEN** the user reopens `- [-] a ❌ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

### Requirement: Next occurrence of repeating tasks

Completing (not failing) a repeating task SHALL insert a new open copy right after it, with the
next date computed from the task's date (or today if it has none) by its repeat rule. The copy SHALL
keep the title, time, repeat rule, priority, manual order, tags, note and subtasks (subtasks reset
to open, without dates). No copy SHALL be created if an open sibling with the same title, date and
repeat rule already exists, so reopening and completing again does not create duplicates.

#### Scenario: Complete a weekly task
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week`
- **THEN** the list contains `- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05` followed by `- [ ] Review 📅 2026-12-12 🔁 every week`

#### Scenario: No duplicate on repeated completion
- **WHEN** the user reopens and completes the same task again
- **THEN** still only one open copy dated 2026-12-12 exists

### Requirement: Postponed counter

Each task SHALL count the days it was postponed in `[postponed::N]`. Moving a dated task to a later
date SHALL add the number of days between the old and the new date. Removing the date SHALL reset
the count to 0, and so SHALL giving a task a date that is today or earlier, unless that date is later
than its old date.

#### Scenario: Move to a later date
- **GIVEN** a task dated 2026-12-05 with `[postponed::1]`
- **WHEN** the user moves it to 2026-12-08
- **THEN** it is saved with `📅 2026-12-08 [postponed::4]`

#### Scenario: Move back to today
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-08 with `[postponed::4]`
- **WHEN** the user moves it to today
- **THEN** the postponed field is removed

### Requirement: Postponed counter on rescheduling

Rescheduling with a reschedule action (task menu, quick-date buttons of the
detail drawer, dropping on a date, batch "Today" / "Tomorrow") SHALL additionally reset the count
whenever the new date is not later than the old one or the task had no date.

#### Scenario: Reschedule earlier
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-10 with `[postponed::3]`
- **WHEN** the user drops it on the card of 2026-12-08
- **THEN** the postponed field is removed

### Requirement: Automatic postponing of overdue tasks

With the setting "Auto-postpone overdue tasks" on (the default), when the Shixu view opens and when
the date changes while it is open, every open task (including subtasks) whose date is before today
SHALL get today's date, and the number of days it was overdue SHALL be added to its postponed count.
This SHALL NOT be added to the undo history.

#### Scenario: Overdue task on opening
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03`
- **WHEN** the user opens the Shixu view
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Setting off
- **GIVEN** the setting is off
- **THEN** overdue tasks keep their dates and are shown as overdue

### Requirement: Moving tasks between lists

The user SHALL be able to move a task (with its subtasks and note) to another list from the task
menu ("Move to list"), the detail drawer's list selector, by dropping it on a list in the sidebar,
a list section or a kanban column, or with the batch action "Move to". A moved task SHALL be appended
at the end of the target list's top-level tasks unless it is dropped onto a task row.

#### Scenario: Drop on a sidebar list
- **WHEN** the user drags a task onto the list `Home` in the sidebar
- **THEN** the task is removed from its list file, appended to `Home.md` and a notice confirms the move

### Requirement: Manual order within lists

In the list boards, dropping a task onto a task row SHALL move it right before that task (in the
same or another list), and dropping it on the end zone below a list's open tasks SHALL move it to
the end of that list. Both SHALL switch the sort mode to "Manual". A task SHALL NOT be dropped onto
itself or one of its own subtasks.

#### Scenario: Reorder within a list
- **GIVEN** the list contains a, b, c in this order and the sort mode is "Priority first"
- **WHEN** the user drags c onto a
- **THEN** the file lists c, a, b and the sort mode is "Manual"

### Requirement: Manual order within a day

In "My day" and "My week", dropping a task onto another open task of the same day SHALL place it
before that task, and dropping it onto the day card SHALL place it at the end of that day. The
day's open tasks SHALL then be numbered 1..n in the new order with `[order::n]`, only tasks whose
number changed SHALL be rewritten, and the sort mode SHALL switch to "Manual".

#### Scenario: Reorder a day
- **GIVEN** today's open tasks are shown as a, b, c
- **WHEN** the user drags c onto a
- **THEN** c gets `[order::1]`, a `[order::2]`, b `[order::3]` and the day is shown as c, a, b

### Requirement: Shared day order and reset

A task SHALL have one
order value shared by every day it appears on. The "Reset manual order" button and the menu item of
the same name on a day header SHALL remove the order field from that day's tasks; the button SHALL
only be shown, and the menu item only be enabled, while the day has ordered tasks.

#### Scenario: Reset the order
- **WHEN** the user clicks "Reset manual order" on that day
- **THEN** the `[order::n]` fields are removed from the day's tasks

### Requirement: Deleting tasks

Deleting a task SHALL remove it with its subtasks and note from the list file, without asking for
confirmation, and show a "Deleted" notice. It SHALL be undoable.

#### Scenario: Delete from the menu
- **WHEN** the user chooses "Delete" in a task's menu
- **THEN** the task's lines are removed from the list file

### Requirement: Batch actions

In batch mode the user SHALL be able to select several top-level tasks and apply one action to all
of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Today" and
"Tomorrow" (reschedule), "Move to" a list (tasks already in it are skipped) and "Delete". After the
action, batch mode SHALL end and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow and batch mode ends

### Requirement: Undo

The plugin SHALL keep an undo history of up to 30 steps for task changes made in the plugin (add,
edit, complete, fail, reopen, reschedule, move, reorder, reset order, delete and batch actions).
Each step SHALL restore the affected list files to their content before the change.

#### Scenario: Batch undo
- **WHEN** the user deletes three tasks of two lists with a batch action and undoes
- **THEN** both list files are restored in one step

### Requirement: Undo access and scope

Undo SHALL be
available with Ctrl/Cmd+Z in the view, the header's "Undo" button (tooltip: the step's label) and
the mobile "⋯" menu, and SHALL show a notice naming the undone step. List creation, renaming,
deletion, settings and automatic postponing SHALL NOT be undoable.

#### Scenario: Undo a completion
- **WHEN** the user completes a task and presses Ctrl+Z
- **THEN** the task is open again and a notice names the undone action

### Requirement: Locating a task in its file

"Open file" on a task SHALL open its list file and, in source mode, place the cursor on the task's
line and scroll it into view. If the file was changed outside the plugin so that the task's
position no longer matches, the first line with the same title SHALL be used; if none matches, the
file SHALL open without moving the cursor.

#### Scenario: Open a subtask in its file
- **WHEN** the user chooses "Open file" on a subtask
- **THEN** the list file opens with the cursor on the subtask's line
