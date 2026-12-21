## ADDED Requirements

### Requirement: Time on rows

A row whose task has spent time or an estimate SHALL show them in its meta as `<spent> / <estimate>`
(`1h30m / 2h`), as the spent time alone when there is no estimate, and as `– / <estimate>` when
nothing is spent. For a task with subtasks the spent time shown SHALL be its own plus that of its
subtasks, and the estimate its own or, if it has none, the sum of its subtasks' estimates. Spent time
above the estimate SHALL be highlighted. Completed and failed tasks SHALL show their time as well.

#### Scenario: Spent and estimate
- **WHEN** the row of `- [ ] Write report [estimate::2h] [spent::1h30m]` is shown
- **THEN** its meta shows `1h30m / 2h`

#### Scenario: Spent only
- **WHEN** the row of `- [ ] a [spent::45m]` is shown
- **THEN** its meta shows `45m`

#### Scenario: Estimate only
- **WHEN** the row of `- [ ] a [estimate::1h]` is shown
- **THEN** its meta shows `– / 1h`

#### Scenario: Over the estimate
- **WHEN** the row of `- [ ] a [estimate::1h] [spent::1h20m]` is shown
- **THEN** `1h20m / 1h` is highlighted

#### Scenario: Time of subtasks
- **GIVEN** `- [ ] p [spent::10m]` with the subtasks `- [ ] c [spent::20m] [estimate::30m]` and `- [ ] d [estimate::1h]`
- **THEN** the row of `p` shows `30m / 1h30m`, and the row of `c` shows `20m / 30m`

#### Scenario: No time
- **WHEN** the row of `- [ ] a` is shown
- **THEN** its meta shows no time

### Requirement: Focus marker on rows

The row of the task of the running or paused focus session SHALL be marked at its circle; if that
task is a subtask, the row of its top-level task SHALL be marked as well. The marker SHALL NOT show
the running time, and other rows SHALL be unchanged.

#### Scenario: Focused task
- **GIVEN** a focus session runs for `Write report`
- **THEN** the row of `Write report` is marked on every board that shows it, and no other row is

#### Scenario: Focused subtask in a collapsed row
- **GIVEN** a focus session runs for `Outline`, a subtask of `Write report`, whose subtasks are collapsed
- **THEN** the row of `Write report` is marked

#### Scenario: Marker removed
- **GIVEN** the row of `Write report` is marked
- **WHEN** the session is stopped
- **THEN** the row is no longer marked

## MODIFIED Requirements

### Requirement: Task menu

Right-clicking a row or its circle, clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Start focus" (open tasks; "Stop focus" for the task of the running focus
session, see focus-timer "Starting focus"); "Move to today", "Move to tomorrow", in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week", for subtasks "Move to new task" (see "Moving a subtask to a new task"); "Move to list" with a submenu of the other lists; "Move up" and "Move down" (open tasks, on boards
where Alt+↑/↓ reorder the task; see task-operations "Moving tasks with the keyboard"); "Cut", "Copy"
and "Paste" (see task-clipboard "Clipboard controls"); for open tasks "Blocked by…" (see `task-dependencies`) and "Waiting for…", and for open waiting tasks also "Follow up" and "Answer received" (see `waiting-for`); "Edit details"; "Open file"; "Delete". In the
desktop app "Move up", "Move down", "Cut", "Copy" and "Paste" SHALL name their keys, e.g.
"Move up (Alt+↑)". In batch mode the menu
of a selected row acts on the whole selection instead when other tasks are selected too (see "Task menu of a batch
selection").

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Menu items of an open task
- **GIVEN** the desktop app on Windows and the list `Home` with open tasks
- **WHEN** the user right-clicks an open task's row
- **THEN** the menu offers "Mark complete", "Mark failed", "Start focus", "Move to today", "Move to tomorrow", "Postpone one week", "Move to list", "Move up (Alt+↑)", "Move down (Alt+↓)", "Cut (Ctrl+X)", "Copy (Ctrl+C)", "Paste (Ctrl+V)", "Blocked by…", "Waiting for…", "Edit details", "Open file" and "Delete"

#### Scenario: Menu of a completed task
- **WHEN** the user right-clicks a completed task's row
- **THEN** the menu offers "Reopen" and no "Mark failed", "Blocked by…" or "Waiting for…"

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

#### Scenario: No move entries where tasks are not reordered
- **WHEN** the user right-clicks a top-level task's row in "Matrix" or "Recurring", or a completed task's row
- **THEN** the menu offers no "Move up" and no "Move down"

#### Scenario: Move entries on a phone
- **GIVEN** a phone showing the list `Home` with the open tasks a, b
- **WHEN** the user long-presses b and chooses "Move up"
- **THEN** `Home.md` lists b, a

#### Scenario: Menu of a waiting task
- **WHEN** the user right-clicks the row of the open task `- [ ] a [waiting::[[Alice]]]`
- **THEN** the menu also offers "Follow up" and "Answer received"

#### Scenario: Menu of the focused task
- **GIVEN** a focus session runs for the task `Write report`
- **WHEN** the user opens the menu of `Write report`
- **THEN** the menu offers "Stop focus" in place of "Start focus"
- **WHEN** the user chooses it
- **THEN** the session stops and its time is recorded
