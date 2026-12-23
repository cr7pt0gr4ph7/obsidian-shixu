## ADDED Requirements

### Requirement: Batch details dialog

The batch details SHALL be a dialog titled "Edit 3 tasks" (with the number of selected tasks) that
names the tasks and offers the fields of the task details that several tasks can share: list, start
date, date, deadline, time, repeat, the date buttons chosen for the task details (see settings "Date
chip settings"; "Clear" is always offered when chosen), estimate, spent, priority, tags, goals and, when
an open task is selected, blockers, people waited for and, when someone is, since when. Title, note,
subtasks and links SHALL be left out. The dialog SHALL close when none of the tasks exists any more.
On phones it SHALL be shown full screen with a "‹ Back" button, as the details are.

#### Scenario: Open from the batch bar
- **GIVEN** batch mode with a and c selected
- **WHEN** the user clicks "Edit details" in the batch bar
- **THEN** the dialog "Edit 2 tasks" opens and names a and c

#### Scenario: Open from the menu of the selection
- **GIVEN** batch mode with a and b selected
- **WHEN** the user right-clicks a and chooses "Edit details"
- **THEN** the dialog "Edit 2 tasks" opens

#### Scenario: Date buttons of the details
- **GIVEN** only "Tomorrow" and "Clear" are chosen as date buttons of the task details
- **WHEN** the batch details open
- **THEN** they offer the buttons "Tomorrow" and "Clear"

#### Scenario: Selected task removed
- **GIVEN** the batch details of one task are open
- **WHEN** the task is deleted elsewhere
- **THEN** the dialog closes

### Requirement: Mixed fields in the batch details

A field SHALL show the value all tasks share, or "Mixed" when they differ. Only fields the user
changes SHALL be applied; a mixed field left alone SHALL keep each task's own value. A mixed date,
time or length SHALL have a button that removes it from every task, after which it reads "None". A
changed field SHALL be marked and have a button that leaves it as it is after all; in "Repeat",
choosing "Mixed" does the same. Setting a field to the value all tasks share SHALL be no change.

#### Scenario: Shared and mixed values
- **GIVEN** three tasks with the same date, two different estimates, priorities and lists
- **WHEN** the batch details open
- **THEN** the date is shown, estimate, priority and list read "Mixed", and "Apply" is disabled

#### Scenario: Untouched fields stay
- **GIVEN** two tasks with different dates, estimates and tags
- **WHEN** the user sets a deadline and applies
- **THEN** both have the deadline and their own date, estimate and tags

#### Scenario: Remove a mixed value
- **GIVEN** two tasks with different estimates
- **WHEN** the user clicks the button that removes the estimate
- **THEN** the field reads "None"
- **WHEN** the user clicks the button that leaves it as it is
- **THEN** it reads "Mixed" and "Apply" is disabled
- **WHEN** the user removes it again and applies
- **THEN** neither task has an estimate

#### Scenario: Mixed repeat
- **GIVEN** a task that repeats every day and one that does not repeat
- **THEN** "Repeat" reads "Mixed"
- **WHEN** the user picks every week, then "Mixed"
- **THEN** nothing is changed
- **WHEN** the user picks every week and applies
- **THEN** both tasks repeat every week

### Requirement: Tags, goals, blockers and people of several tasks

Tags, goals, blockers and people waited for SHALL each show one pill per entry any of the tasks has.
An entry only some tasks have SHALL have a dashed border and their number, such as "2/3", a `+` button that
adds it to every task and a `×` button that removes it from every task; an entry all of them have
SHALL have only the `×`. The input after the pills SHALL add an entry to every task. A pill to be added
or removed SHALL be marked and have a button that takes the change back. All other entries of a task
SHALL stay. Only tasks that can block every selected task SHALL be suggested as blockers. The numbers
of blockers and people SHALL count open tasks only.

#### Scenario: Tags some tasks have
- **GIVEN** a has `#both #one #gone` and b has `#both #two`
- **THEN** `#one` shows "1/2" and `#both` no number
- **WHEN** the user clicks `+` on `#one` and `×` on `#gone`, adds `new` and applies
- **THEN** a has `#both #one #new` and b has `#both #two #one #new`

#### Scenario: Take a change back
- **GIVEN** the user clicked `×` on a tag only one of two tasks has
- **WHEN** the user takes the change back
- **THEN** the pill shows "1/2" again and "Apply" is disabled

#### Scenario: Goals of several tasks
- **GIVEN** a names the goal `Read`, and b names `Read` and `Run`
- **WHEN** the user removes `Read`, adds `Swim` and applies
- **THEN** a names `Swim`, and b names `Run` and `Swim`

#### Scenario: Blockers of several tasks
- **GIVEN** a and b are selected and the task `after` is blocked by a
- **THEN** `after` is not suggested as a blocker
- **WHEN** the user adds the blocker `invoice` and applies
- **THEN** a and b are blocked by `invoice`

#### Scenario: People and closed tasks
- **GIVEN** a waits for Bob since 2026-12-01, b waits for nobody and c is completed
- **WHEN** the user adds Ann and applies on 2026-12-05
- **THEN** a waits for Bob and Ann since 2026-12-01, b waits for Ann since 2026-12-05 and c is unchanged

### Requirement: Applying the batch details

Unlike the details of one task, the batch details SHALL save nothing until "Apply", which SHALL be
disabled while nothing is changed. Ctrl/Cmd+Enter, and Enter in a date, time or length input, SHALL
apply; a tag or name typed but not entered yet SHALL count, and a length that cannot be read SHALL be
rejected with a notice. "Cancel", the close button, Escape and a click outside the dialog SHALL close it
without a change, with batch mode and the selection kept.

#### Scenario: Apply
- **GIVEN** the user changed the date, a tag and the priority of three tasks
- **WHEN** the user clicks "Apply"
- **THEN** the dialog closes, all three tasks are changed and batch mode ends

#### Scenario: Cancel
- **GIVEN** the user changed the date in the batch details
- **WHEN** the user clicks "Cancel"
- **THEN** no task is changed, and batch mode is on with the same tasks selected

#### Scenario: Apply with the keyboard
- **GIVEN** the user typed `30m` in "Estimate" and is still in the input
- **WHEN** the user presses Ctrl+Enter
- **THEN** every task has the estimate 30 minutes

#### Scenario: Invalid length
- **GIVEN** both tasks have the estimate 1 hour
- **WHEN** the user types `soon` in "Estimate"
- **THEN** a notice is shown, the input shows 1 hour again and "Apply" is disabled
