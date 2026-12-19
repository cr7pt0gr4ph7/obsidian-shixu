## MODIFIED Requirements

### Requirement: Task menu

Right-clicking a row or its circle, clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Move to today", "Move to tomorrow", in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week"; "Move to list" with a submenu of the other lists; "Move up" and "Move down" (open tasks, where
the keyboard can move the task; see task-operations "Moving tasks with the keyboard"); "Cut", "Copy"
and "Paste" (see task-clipboard "Clipboard controls"); "Edit details"; "Open file"; "Delete". In the
desktop app "Move up", "Move down", "Cut", "Copy" and "Paste" SHALL name their keys, e.g.
"Move up (Alt+↑)".

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Menu items of an open task
- **GIVEN** the desktop app on Windows and the list `Home` with open tasks
- **WHEN** the user right-clicks an open task's row
- **THEN** the menu offers "Mark complete", "Mark failed", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Move up (Alt+↑)", "Move down (Alt+↓)", "Cut (Ctrl+X)", "Copy (Ctrl+C)", "Paste (Ctrl+V)", "Edit details", "Open file" and "Delete"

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

#### Scenario: No move entries without manual order
- **WHEN** the user right-clicks a top-level task's row in "Matrix", or a completed task's row
- **THEN** the menu offers no "Move up" and no "Move down"

#### Scenario: Move entries on a phone
- **GIVEN** a phone showing the list `Home` with the open tasks a, b
- **WHEN** the user long-presses b and chooses "Move up"
- **THEN** `Home.md` lists b, a
