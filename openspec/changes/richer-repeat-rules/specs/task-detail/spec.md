## MODIFIED Requirements

### Requirement: Dates, time and repeat

The drawer SHALL have inputs for start date ("Start date (optional, for multi-day)"), due date, time
and a repeat selector (see recurrence "Repeat selector" and "Custom repeat editor"), and show "N days"
for multi-day tasks. For an open task with a repeat rule, a button "Skip this occurrence" SHALL be
shown next to the repeat selector (see task-operations "Skipping an occurrence"); after a skip the
drawer SHALL show the next occurrence, or the skipped task when the series has ended.

#### Scenario: Start date on an undated task
- **WHEN** the user sets the start date 2026-12-08 on a task without a date
- **THEN** the task is saved with `🛫 2026-12-08 📅 2026-12-08`

#### Scenario: Inputs
- **WHEN** a task is opened in the drawer
- **THEN** it shows the inputs "Start date (optional, for multi-day)", due date and time, and the repeat selector

#### Scenario: Range badge
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **WHEN** it is opened in the drawer
- **THEN** "3 days" is shown

#### Scenario: Skip from the drawer
- **GIVEN** today is 2026-12-05
- **WHEN** the user opens `- [ ] Review 📅 2026-12-05 🔁 every week` in the drawer and clicks "Skip this occurrence"
- **THEN** the occurrence is skipped and the drawer shows the task `Review` dated 2026-12-12

#### Scenario: No skip button without a rule
- **WHEN** the user opens `- [ ] a 📅 2026-12-05` in the drawer
- **THEN** no "Skip this occurrence" button is shown

### Requirement: Completing on another day

Right-clicking "Complete" in the drawer footer of an open task SHALL open a menu with "Completed
yesterday" and "Completed on…". "Completed yesterday" SHALL complete the task with yesterday's
date as its completion date. "Completed on…" SHALL open a popover above the button with a date
field (yesterday by default, no later than today), "Complete" and "Cancel". Committing the popover
with "Complete" or Enter SHALL complete the task with the entered date; Escape, "Cancel" or a click
outside SHALL close it without changing the task. A repeating task SHALL get its next occurrence as
when it is completed today, except that a rule ending in `when done` counts from the entered date
(see recurrence "Repeat from completion"). "Reopen" SHALL have no such menu.

#### Scenario: Completed yesterday
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Complete" on `- [ ] a` and chooses "Completed yesterday"
- **THEN** the line becomes `- [x] a ✅ 2026-12-04` and the footer shows "Reopen"

#### Scenario: Completed on a picked date
- **GIVEN** today is 2026-12-05
- **WHEN** the user right-clicks "Complete" on `- [ ] a`, chooses "Completed on…", enters 2026-11-28 and presses Enter
- **THEN** the line becomes `- [x] a ✅ 2026-11-28`

#### Scenario: Cancel the popover
- **WHEN** the user opens the "Completed on…" popover and presses Escape
- **THEN** the popover closes, the task stays open and the drawer stays open

#### Scenario: No future completion date
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters 2026-12-06 in the "Completed on…" popover
- **THEN** its "Complete" button is disabled

#### Scenario: Rule counting from completion
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] a 📅 2026-12-01 🔁 every 10 days when done` with "Completed yesterday"
- **THEN** the line becomes `- [x] a 📅 2026-12-01 🔁 every 10 days when done ✅ 2026-12-04` and the next occurrence is dated 2026-12-14
