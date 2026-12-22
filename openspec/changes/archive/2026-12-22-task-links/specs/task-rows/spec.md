## MODIFIED Requirements

### Requirement: Row meta information

For an
open task the meta SHALL be: a note icon (tooltip: the note), a link icon (see `task-links`), its tags as chips, on "My day", "My
week" and "My month" the name of its list after a small folder icon, the repeat rule
(`↻ Weekly`), its date (relative, e.g. "Today", "Tomorrow", a weekday, `12/9 Wed`) with its time,
a multi-day range, or "From <date>" for a start date only, and "Postponed N days" if it was postponed
or is overdue. Overdue dates SHALL be highlighted.

#### Scenario: Overdue task
- **GIVEN** today is 2026-12-05 and auto-postpone is off
- **WHEN** the row of `- [ ] a 📅 2026-12-03` is shown
- **THEN** its date is highlighted as overdue and it shows "Postponed 2 days"

#### Scenario: Note icon
- **GIVEN** a task with the note lines `first` and `second`
- **THEN** its row shows a note icon with the tooltip `first` / `second`

#### Scenario: Tags and repeat rule
- **GIVEN** the interface is English and the task `- [ ] a #work 🔁 every week`
- **THEN** its row shows the chip `#work` and `↻ Weekly`

#### Scenario: Relative dates
- **GIVEN** the interface is English and today is Saturday 2026-12-05
- **THEN** a task dated 2026-12-05 shows "Today", one dated 2026-12-06 "Tomorrow", one dated 2026-12-09 "Wed" and one dated 2026-12-16 "12/16 Wed"

#### Scenario: Date with time
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 📅 2026-12-06 ⏰ 09:30` is shown
- **THEN** its meta shows "Tomorrow 09:30"

#### Scenario: Multi-day range
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10` is shown in "All"
- **THEN** its meta shows `12/8~12/10 · 3 days`

#### Scenario: Start date only
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 🛫 2026-12-06` is shown
- **THEN** its meta shows "From Tomorrow"

#### Scenario: Postponed task not overdue
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 📅 2026-12-05 [postponed::3]` is shown
- **THEN** it shows "Postponed 3 days" and its date is not highlighted

### Requirement: Task menu

Right-clicking a row or its circle, clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Start focus" (open tasks; "Stop focus" for the task of the running focus
session, see focus-timer "Starting focus"); "Move to today", "Move to tomorrow", in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week", for subtasks "Move to new task" (see "Moving a subtask to a new task") and "Convert to link" (see `task-links`); "Move to list" with a submenu of the other lists; "Move up" and "Move down" (open tasks, on boards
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
