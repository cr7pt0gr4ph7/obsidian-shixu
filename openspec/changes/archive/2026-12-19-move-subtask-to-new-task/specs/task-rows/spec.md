## MODIFIED Requirements

### Requirement: Task menu

Right-clicking a row or its circle, clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Move to today", "Move to tomorrow", in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week", for subtasks "Move to new task" (see "Moving a subtask to a new task"); "Move to list" with a submenu of the other lists; "Edit details"; "Open file"; "Delete". In batch mode the menu
of a selected row acts on the whole selection instead when other tasks are selected too (see "Task menu of a batch
selection").

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Menu items of an open task
- **WHEN** the user right-clicks an open task's row
- **THEN** the menu offers "Mark complete", "Mark failed", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Edit details", "Open file" and "Delete"

#### Scenario: Menu of a completed task
- **WHEN** the user right-clicks a completed task's row
- **THEN** the menu offers "Reopen" and no "Mark failed"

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
- **THEN** a `⋯` button is shown over the right end of the row, left of the subtask chevron, without moving the title or the meta information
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

## ADDED Requirements

### Requirement: Moving a subtask to a new task

"Move to new task" in a subtask's menu SHALL move it to a new task right below its task (see
task-operations "Moving a subtask to a new task"), expand the new task's row and show its title as
an empty, focused field whose placeholder is the parent's title, like the "Add task" field. Enter or
moving the focus out of the field SHALL keep the new task, titled with the typed text, or with the
parent's title if nothing was typed, and turn the field back into the title. Escape SHALL cancel the
operation and return to the state before "Move to new task". The menu of a top-level task SHALL NOT
offer it.

#### Scenario: Menu item only for subtasks
- **WHEN** the user opens the menu of a subtask
- **THEN** "Move to new task" follows "Postpone one week"; the menu of a top-level task has no such item

#### Scenario: Keep the parent's title
- **GIVEN** the task "Plan trip" with the subtask "Book hotel"
- **WHEN** the user chooses "Move to new task" on "Book hotel" and presses Enter without typing
- **THEN** a new task "Plan trip" with the subtask "Book hotel" follows the first one

#### Scenario: Type a title
- **WHEN** the user chooses "Move to new task", types "Hotel" and presses Enter or clicks elsewhere
- **THEN** the new task is titled "Hotel"

#### Scenario: Escape cancels
- **WHEN** the user chooses "Move to new task" and presses Escape in the field
- **THEN** the subtask is back under its parent at its old position and the new task is gone
