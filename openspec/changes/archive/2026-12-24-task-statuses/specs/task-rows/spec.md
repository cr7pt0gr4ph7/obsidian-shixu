## MODIFIED Requirements

### Requirement: Task menu

Right-clicking a row (the circle opens the status menu instead, see task-statuses "Status menu"), clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Status" with a submenu of the statuses (see task-statuses "Status menu"); "Start focus" (open tasks; "Stop focus" for the task of the running focus
session, see focus-timer "Starting focus"); "Move to today", "Move to tomorrow" (completed and failed tasks: "Move to yesterday"; see "Completion date from the task menu"), in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week", for subtasks "Move to new task" (see "Moving a subtask to a new task") and "Convert to link" (see `task-links`); "Move to list" with a submenu of the other lists, and "Duplicate" (see task-operations "Duplicating tasks"); for open waiting tasks "Follow up" and "Answer received" (see `waiting-for`); "Edit details"; "Open file"; "Delete". In batch mode the menu
of a selected row acts on the whole selection instead when other tasks are selected too (see "Task menu of a batch
selection").

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Menu items of an open task
- **GIVEN** the desktop app on Windows and the list `Home` with open tasks
- **WHEN** the user right-clicks an open task's row
- **THEN** the menu offers "Mark complete", "Mark failed", "Status", "Start focus", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Duplicate", "Edit details", "Open file" and "Delete", and nothing else

#### Scenario: Menu of a completed task
- **WHEN** the user right-clicks a completed task's row
- **THEN** the menu offers "Reopen", "Move to today", "Move to yesterday" and a disabled "Postpone one week", and no "Mark failed" or "Move to tomorrow"

#### Scenario: Move to list submenu
- **GIVEN** the lists `Inbox`, `Work` and `Home`, and a task in `Inbox`
- **WHEN** the user opens "Move to list"
- **THEN** the submenu offers `Work` and `Home`

#### Scenario: Move to today and tomorrow
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Move to today" or "Move to tomorrow"
- **THEN** the task's date becomes 2026-12-05 or 2026-12-06

#### Scenario: Right-click the circle
- **WHEN** the user right-clicks the circle of a task
- **THEN** the status menu opens and the task is not completed

#### Scenario: Menu button on hover
- **WHEN** the user hovers over a task row, or the focus is in it
- **THEN** a `⋯` button is shown over the right end of the row without moving the title or the meta information
- **WHEN** the user clicks it
- **THEN** the task menu opens and the drawer does not open

#### Scenario: No menu button on phones
- **GIVEN** a view narrower than 760 pixels
- **THEN** task rows show no `⋯` button, and long-press opens the menu

#### Scenario: Long-press on a touch device
- **GIVEN** a touch device
- **WHEN** the user holds a task row for 500 ms without moving
- **THEN** the device vibrates briefly and the task menu opens

#### Scenario: Long-press cancelled by moving
- **GIVEN** a touch device
- **WHEN** the user touches a task row and moves the finger 20 pixels within 500 ms
- **THEN** no menu opens

#### Scenario: Menu of a waiting task
- **WHEN** the user right-clicks the row of the open task `- [ ] a [waiting::[[Alice]]]`
- **THEN** the menu also offers "Follow up" and "Answer received"

#### Scenario: Menu of the focused task
- **GIVEN** a focus session runs for the task `Write report`
- **WHEN** the user opens the menu of `Write report`
- **THEN** the menu offers "Stop focus" in place of "Start focus"
- **WHEN** the user chooses it
- **THEN** the session stops and its time is recorded

#### Scenario: Duplicate from the menu
- **GIVEN** the list `a`, `b`
- **WHEN** the user right-clicks `a` and chooses "Duplicate"
- **THEN** the list reads `a`, `a`, `b`, a notice reads "Task duplicated" and the drawer does not open

#### Scenario: Duplicate in the menu of a completed task and of a subtask
- **WHEN** the user right-clicks a completed task's row, or a subtask's row
- **THEN** the menu offers "Duplicate"

#### Scenario: Duplicate when there is only one list
- **GIVEN** the only list is `Inbox`
- **WHEN** the user right-clicks a task
- **THEN** the menu offers "Duplicate" and no "Move to list"

### Requirement: Task menu of a batch selection

In batch mode, when more than one of the tasks the batch actions apply to (see "Batch selection per view") is selected, the task menu (see "Task menu") of a selected row SHALL apply
its actions to every selected task, not just to that row: "Mark complete" and "Mark failed" (when an open task is selected; both change only the open
tasks), "Reopen" (when a completed or failed task is selected; it changes only those), "Status" with a submenu of the statuses (every selected task gets the chosen status, see task-statuses "Status menu"), "Move to today", "Move to
tomorrow", in "My day" and "My week" "Move to shelf" or, when every selected task is shelved, "Move out of shelf",
"Postpone one week", "Move to list" with a submenu of the lists that do not already hold every selected task, "Duplicate"
(every selected task gets a copy, see task-operations "Duplicating tasks"), "Edit details"
(see task-operations "Editing several tasks at once"), "Cut" and "Copy" (see task-clipboard "Clipboard controls"), and "Delete". With no open task selected, "Move to
yesterday" SHALL take the place of "Move to tomorrow" and "Postpone one week" SHALL be disabled (see "Completion date
from the task menu"). "Open file" SHALL be left out. The batch bar's `⋯` opens the same menu (see task-operations "Batch bar menu"). As with the batch bar's actions, each action SHALL be one
undo step, after it batch mode SHALL stay on with the same tasks selected, except deleted ones, and a notice SHALL report how many tasks were changed. The menu of a row
that is not selected, or that is the only selected row, SHALL be the usual task menu and act only on that row; batch
mode SHALL stay on and the selection SHALL stay as it is, except that a deleted task is no longer selected.

#### Scenario: Reschedule the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `a` and chooses "Move to tomorrow"
- **THEN** `a` and `c` get tomorrow's date, `b` keeps its date, a notice reports 2 tasks moved to tomorrow, and batch mode stays on with `a` and `c` selected

#### Scenario: Menu items of a batch selection
- **GIVEN** batch mode with an open and a completed task selected
- **WHEN** the user right-clicks one of them
- **THEN** the menu offers "Mark complete", "Mark failed", "Reopen", "Status", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Duplicate", "Edit details", "Cut", "Copy" and "Delete", and no "Open file"

#### Scenario: Mark the selection as failed in one undo step
- **GIVEN** batch mode with two open tasks selected
- **WHEN** the user chooses "Mark failed" in the menu of one of them, then undoes once
- **THEN** both tasks were marked failed, and after the undo both are open again

#### Scenario: Menu of a row outside the selection
- **GIVEN** batch mode with the task `a` selected and `b` not
- **WHEN** the user right-clicks `b` and chooses "Move to tomorrow"
- **THEN** only `b` gets tomorrow's date, `a` stays selected and batch mode stays on

#### Scenario: Menu of the only selected row
- **GIVEN** batch mode with only the task `a` selected
- **WHEN** the user right-clicks `a`
- **THEN** the usual task menu opens, with "Edit details" and "Open file"; choosing "Move to tomorrow" gives `a` tomorrow's date, and `a` stays selected and batch mode stays on

#### Scenario: Copy the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected
- **WHEN** the user right-clicks `a` and chooses "Copy"
- **THEN** the clipboard holds the lines of `a` and `c`, a notice reports 2 tasks and batch mode stays on

#### Scenario: Duplicate the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `a` and chooses "Duplicate"
- **THEN** `a` and `c` each get a copy right after them, `b` does not, a notice reads "Duplicated 2 tasks" and batch mode stays on
