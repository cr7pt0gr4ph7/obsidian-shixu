## ADDED Requirements

### Requirement: Deadline-only tasks

A task with a deadline but neither a date nor a start date is a deadline-only task. Wherever the
plugin places, sorts, groups, filters or counts tasks by their date (the planning boards, the sort
modes, the quick filter "Today", the matrix's date filters, section counts, statistics and
reports), it SHALL use the deadline of a deadline-only task as its date. For a task that has a date
or a start date the deadline SHALL NOT be used for any of these.

#### Scenario: Sorted by the deadline
- **GIVEN** the sort mode "Date first" and the open tasks `- [ ] a 📅 2026-12-12`, `- [ ] b 🗓️ 2026-12-10` and `- [ ] c 📅 2026-12-08 🗓️ 2026-12-20`
- **THEN** a list shows them in the order `c`, `b`, `a`

#### Scenario: Today filter
- **GIVEN** today is 2026-12-18 and the tasks `- [ ] a 🗓️ 2026-12-18` and `- [ ] b 📅 2026-12-20 🗓️ 2026-12-18`
- **WHEN** the user picks the quick filter "Today"
- **THEN** `a` is shown and `b` is not

#### Scenario: Next week's plan in the weekly report
- **GIVEN** today is Friday 2026-12-18 and the open task `- [ ] Tax return 🗓️ 2026-12-23`
- **WHEN** the user copies the weekly report
- **THEN** the plan for next week lists `Tax return`

### Requirement: Deadlines are never moved by rescheduling

A deadline SHALL only change when the user edits it in the detail drawer or by editing the file.
Automatic postponing, "Postpone all overdue", the task menu's date actions, the quick date buttons,
drops on a day, calendar day or hour slot, and the batch actions SHALL change the task's date and
SHALL leave its deadline as it is, also when the new date is after the deadline. A deadline-only
task SHALL NOT be changed by automatic postponing, and changing, setting or removing a deadline
SHALL NOT change the postponed count.

#### Scenario: Auto-postpone keeps the deadline
- **GIVEN** today is 2026-12-10 and the open task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] Report 📅 2026-12-10 🗓️ 2026-12-11 [postponed::2]`

#### Scenario: Auto-postpone past the deadline
- **GIVEN** today is 2026-12-14 and the open task `- [ ] Report 📅 2026-12-10 🗓️ 2026-12-11 [postponed::2]`
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] Report 📅 2026-12-14 🗓️ 2026-12-11 [postponed::6]`

#### Scenario: Deadline-only task is not postponed
- **GIVEN** today is 2026-12-14 and the open task `- [ ] Tax return 🗓️ 2026-12-11`
- **WHEN** Obsidian starts
- **THEN** the line is unchanged and no notice counts the task

#### Scenario: Drop on a day keeps the deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **WHEN** the user drops it on the card of 2026-12-09
- **THEN** it is saved with `📅 2026-12-09 🗓️ 2026-12-11 [postponed::1]`

#### Scenario: Editing the deadline keeps the postponed count
- **GIVEN** the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11 [postponed::3]`
- **WHEN** the user changes its deadline to 2026-12-18 in the detail drawer
- **THEN** it is saved with `📅 2026-12-08 🗓️ 2026-12-18 [postponed::3]`

### Requirement: Planning a deadline-only task

Rescheduling a deadline-only task with a reschedule action (task menu, quick date buttons of the
detail drawer, dropping on a day, calendar day or hour slot, batch "Today" / "Tomorrow") SHALL give
it that day as its date and keep its deadline; as for any first date, this SHALL NOT count as a
postponement.

#### Scenario: Drop a deadline-only task on a day
- **GIVEN** the task `- [ ] Tax return 🗓️ 2026-12-11`, shown on the card of 2026-12-11 in "My week"
- **WHEN** the user drops it on the card of 2026-12-09
- **THEN** it is saved as `- [ ] Tax return 📅 2026-12-09 🗓️ 2026-12-11` and appears on December 9 only

#### Scenario: Tomorrow from the menu
- **GIVEN** today is 2026-12-18 and the open task `- [ ] Tax return 🗓️ 2026-12-15`
- **WHEN** the user chooses "Tomorrow" in its menu
- **THEN** it is saved as `- [ ] Tax return 📅 2026-12-19 🗓️ 2026-12-15`, without a postponed field

#### Scenario: Drop on an hour slot
- **GIVEN** the task `- [ ] Tax return 🗓️ 2026-12-11`
- **WHEN** the user drops it on the 10:00 slot of 2026-12-09 in "Schedule"
- **THEN** it is saved as `- [ ] Tax return 📅 2026-12-09 🗓️ 2026-12-11 ⏰ 10:00`

### Requirement: Overdue by deadline

An open task whose deadline is before today SHALL count as overdue wherever the plugin shows or
counts overdue tasks (the quick filter "Postponed", the matrix's "Postponed" filter, the count of
postponed or overdue tasks in "Statistics"), whatever its date is.

#### Scenario: Postponed filter with a passed deadline
- **GIVEN** today is 2026-12-18 and the open tasks `- [ ] a 📅 2026-12-20 🗓️ 2026-12-16` and `- [ ] b 📅 2026-12-20 🗓️ 2026-12-22`
- **WHEN** the user picks the quick filter "Postponed"
- **THEN** `a` is shown and `b` is not

#### Scenario: Completed task is not overdue
- **GIVEN** today is 2026-12-18 and the task `- [x] a 🗓️ 2026-12-16 ✅ 2026-12-17`
- **WHEN** the user picks the quick filter "Postponed"
- **THEN** `a` is not shown

### Requirement: Deadline of the next occurrence

The next occurrence of a repeating task with a date and a deadline SHALL get a deadline as many
days after (or before) its new date as the completed task's deadline was from its date. The next
occurrence of a repeating deadline-only task SHALL be deadline-only, with the next deadline
computed from the completed task's deadline by its repeat rule; no copy SHALL be created if an open
sibling with the same title, deadline and repeat rule already exists.

#### Scenario: Date and deadline move together
- **GIVEN** today is 2026-12-08
- **WHEN** the user completes `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11 🔁 every week`
- **THEN** the copy is `- [ ] Report 📅 2026-12-15 🗓️ 2026-12-18 🔁 every week`

#### Scenario: Distance is kept after postponing
- **GIVEN** today is 2026-12-10
- **WHEN** the user completes `- [ ] Report 📅 2026-12-10 🗓️ 2026-12-11 🔁 every week [postponed::2]`
- **THEN** the copy is `- [ ] Report 📅 2026-12-17 🗓️ 2026-12-18 🔁 every week`

#### Scenario: Repeating deadline-only task
- **GIVEN** today is 2026-12-09
- **WHEN** the user completes `- [ ] Rent 🗓️ 2026-12-31 🔁 every month`
- **THEN** the copy is `- [ ] Rent 🗓️ 2027-01-31 🔁 every month`
