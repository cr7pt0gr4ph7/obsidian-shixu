## MODIFIED Requirements

### Requirement: Task menu

Right-clicking a row or its circle, clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Start focus" (open tasks; "Stop focus" for the task of the running focus
session, see focus-timer "Starting focus"); "Move to today", "Move to tomorrow" (completed and failed tasks: "Move to yesterday"; see "Completion date from the task menu"), in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week", for subtasks "Move to new task" (see "Moving a subtask to a new task") and "Convert to link" (see `task-links`); "Move to list" with a submenu of the other lists, "Duplicate" (see task-operations "Duplicating tasks") and "Save as template…" (see templates "Saving a task as a template"); for open waiting tasks "Follow up" and "Answer received" (see `waiting-for`); "Edit details"; "Open file"; "Delete". In batch mode the menu
of a selected row acts on the whole selection instead when other tasks are selected too (see "Task menu of a batch
selection").

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Menu items of an open task
- **GIVEN** the desktop app on Windows and the list `Home` with open tasks
- **WHEN** the user right-clicks an open task's row
- **THEN** the menu offers "Mark complete", "Mark failed", "Start focus", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Duplicate", "Save as template…", "Edit details", "Open file" and "Delete", and nothing else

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
- **THEN** the task menu opens and the task is not completed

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

#### Scenario: Save as template in the menu
- **WHEN** the user right-clicks a task's row, or a subtask's row
- **THEN** the menu offers "Save as template…"

#### Scenario: No Save as template for a batch selection
- **GIVEN** batch mode with two tasks selected
- **WHEN** the user right-clicks one of them
- **THEN** the menu offers no "Save as template…"
