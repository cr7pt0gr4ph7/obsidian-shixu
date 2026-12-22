## MODIFIED Requirements

### Requirement: Row meta information

For an
open task the meta SHALL be: a note icon (tooltip: the note), its tags as chips, on "My day", "My
week" and "My month" the name of its list after a small folder icon, the repeat rule
(`↻ Weekly`, see recurrence "Human-readable rule names") followed by the end of its series
(`· until 12/15` for `until`, `· 3 left` for the occurrences left, or `· last time` when one is
left), its date (relative, e.g. "Today", "Tomorrow", a weekday, `12/9 Wed`) with its time,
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

#### Scenario: End of a series in the meta
- **GIVEN** the interface is English
- **THEN** `- [ ] a 🔁 every week until December 15, 2026` shows `↻ Weekly · until 12/15`,
  `- [ ] b 🔁 every week on Monday for 10 times [repeatLeft::3]` shows `↻ Weekly on Mon · 3 left`,
  `- [ ] c 🔁 every day for 5 times` shows `↻ Daily · 5 left` and
  `- [ ] d 🔁 every day [repeatLeft::1]` shows `↻ Daily · last time`

#### Scenario: End of a series in Chinese
- **GIVEN** the interface is Chinese
- **THEN** `- [ ] a 🔁 every week until December 15, 2026` shows `↻ 每周 · 至12/15` and
  `- [ ] b 🔁 every 10 days when done [repeatLeft::3]` shows `↻ 完成后每10天 · 剩3次`

#### Scenario: Overdue repeating task with auto-postpone on
- **GIVEN** today is 2026-12-05 and auto-postpone is on
- **WHEN** the row of `- [ ] a 📅 2026-12-03 🔁 every 2 weeks` is shown
- **THEN** its date is highlighted as overdue and it shows "Postponed 2 days"

### Requirement: Meta of completed tasks

For a completed, failed or skipped task the meta SHALL be
"Completed <date> <weekday>", "Failed <date> <weekday>" or "Skipped <date> <weekday>". Open important and urgent tasks SHALL be
marked by priority color.

#### Scenario: Completed task
- **WHEN** a task completed on Saturday 2026-12-05 is shown
- **THEN** its meta reads "Completed 2026-12-05 Sat"

#### Scenario: Failed task
- **WHEN** a task failed on Saturday 2026-12-05 is shown
- **THEN** its meta reads "Failed 2026-12-05 Sat"

#### Scenario: No tags or dates for completed tasks
- **WHEN** the row of `- [x] a #work 📅 2026-12-03 ✅ 2026-12-05` is shown
- **THEN** its meta shows only "Completed 2026-12-05 Sat"

#### Scenario: Priority color
- **GIVEN** an open important and urgent task and an open normal task
- **THEN** the first row is marked with the color of quadrant Ⅰ and the second has no priority color

#### Scenario: Skipped occurrence
- **WHEN** the row of `- [-] a 📅 2026-12-05 🔁 every week [skipped::yes] ❌ 2026-12-05` is shown
- **THEN** its meta reads "Skipped 2026-12-05 Sat"

### Requirement: Task menu

Right-clicking a row or its circle, clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Skip this occurrence" (open tasks with a repeat rule, see task-operations
"Skipping an occurrence"); "Move to today", "Move to tomorrow", in "My day" and "My week" for top-level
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

#### Scenario: Skip in the menu of a repeating task
- **WHEN** the user right-clicks the row of the open task `- [ ] Review 📅 2026-12-05 🔁 every week`
- **THEN** the menu offers "Skip this occurrence" after "Mark failed"
- **WHEN** the user chooses it
- **THEN** the occurrence is skipped and the next one is inserted after it
