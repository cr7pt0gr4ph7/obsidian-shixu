## ADDED Requirements

### Requirement: Applying a proposed timetable

Applying a timetable preview (see planning-boards "Timetable preview") SHALL give every task with a
block the block's start as its time and mark the time as proposed (see task-file-format "Proposed
time marker"). Open tasks of the shown day whose proposed time has no block any more (removed from
the preview, not fitting, or blocked or waiting) SHALL lose their time and the marker. Dates, postponed counts and manual
order SHALL NOT change. The whole operation SHALL be one undo step labeled with the number of tasks
that got a time, and a notice SHALL state that number.

#### Scenario: Apply writes times and markers
- **GIVEN** a preview on 2026-12-21 with `a` 09:00–09:30 and `b` 10:10–10:40 for the lines `- [ ] a 📅 2026-12-21 [important::yes]` and `- [ ] b 📅 2026-12-21`
- **WHEN** the user clicks "Apply"
- **THEN** the lines become `- [ ] a 📅 2026-12-21 ⏰ 09:00 [important::yes] [proposed::yes]` and `- [ ] b 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`, and the notice reads "Scheduled 2 tasks"

#### Scenario: One undo step
- **GIVEN** the user applied a preview with five tasks from two lists
- **WHEN** the user undoes once
- **THEN** both list files have their previous content and the notice reads "Undone: fit my day (5 tasks)"

#### Scenario: Overdue task keeps its date
- **GIVEN** today is 2026-12-21, "Auto-postpone overdue tasks" is off, and a preview proposes 09:00 for `- [ ] a 📅 2026-12-18`
- **WHEN** the user clicks "Apply"
- **THEN** the line becomes `- [ ] a 📅 2026-12-18 ⏰ 09:00 [proposed::yes]`

#### Scenario: Blocked task loses its proposed time
- **GIVEN** today is 2026-12-21 and the list `Work` holds the open tasks `- [ ] a 📅 2026-12-21 ^a1` and `- [ ] b 📅 2026-12-21 ⏰ 10:10 [proposed::yes] [blockedBy::[[Work#^a1]]]`
- **WHEN** the user clicks "Re-fit from now" and then "Apply"
- **THEN** the line of `b` becomes `- [ ] b 📅 2026-12-21 [blockedBy::[[Work#^a1]]]`

#### Scenario: Re-fit removes a time that no longer fits
- **GIVEN** today is 2026-12-21 and the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user clicks "Re-fit from now", removes the block of `a` with `✕` and clicks "Apply"
- **THEN** the line becomes `- [ ] a 📅 2026-12-21`

### Requirement: Proposed times belong to their day

Whenever the date of a task with a proposed time changes (by a reschedule action, a batch action,
an edit in the detail drawer, a drop on a day or automatic postponing), the plugin SHALL remove the
time and the marker. Setting or changing the time of a task by hand (detail drawer
or a drop on an hour slot of "Schedule") SHALL remove the marker and keep the time that was set, also when the same action changes the date. Completing, failing
and reopening a task SHALL keep its time and marker.

#### Scenario: Tomorrow drops the proposed time
- **GIVEN** today is 2026-12-21 and the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user chooses "Tomorrow" in the task menu
- **THEN** the line becomes `- [ ] a 📅 2026-12-22 [postponed::1]`

#### Scenario: Chosen time survives a reschedule
- **GIVEN** today is 2026-12-21 and the line `- [ ] b 📅 2026-12-21 ⏰ 15:00`
- **WHEN** the user chooses "Tomorrow" in the task menu
- **THEN** the line becomes `- [ ] b 📅 2026-12-22 ⏰ 15:00 [postponed::1]`

#### Scenario: Editing the time makes it the user's
- **GIVEN** the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user changes the time to 11:00 in the detail drawer
- **THEN** the line becomes `- [ ] a 📅 2026-12-21 ⏰ 11:00`

#### Scenario: Drop on an hour slot
- **GIVEN** "Schedule" shows 2026-12-22 and the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user drops the task on the 14:00 slot
- **THEN** the task is saved with `📅 2026-12-22 ⏰ 14:00` and without the proposed field

#### Scenario: Clearing the time
- **GIVEN** the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user clears the time in the detail drawer
- **THEN** the line becomes `- [ ] a 📅 2026-12-21`

#### Scenario: Completing keeps the time
- **GIVEN** today is 2026-12-21 and the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user completes the task
- **THEN** the line becomes `- [x] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes] ✅ 2026-12-21`

## MODIFIED Requirements

### Requirement: Automatic postponing of overdue tasks

With the setting "Auto-postpone overdue tasks" on (the default), when Quiet Tasks first loads the task
lists after Obsidian starts and when the date changes while Obsidian is running, whether or not the
Quiet Tasks view is open, every open task (including subtasks) whose date is before today, except shelved
tasks, SHALL get today's date, and the number of days it was overdue SHALL be added to its postponed count.
A proposed time of such a task SHALL be removed with its marker (see "Proposed times belong to their
day"); other times SHALL be kept.
When at least one task was moved, a notice SHALL say how many. This SHALL NOT be added to the undo history.

#### Scenario: Overdue task on opening
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Setting off
- **GIVEN** the setting is off
- **THEN** overdue tasks keep their dates and are shown as overdue

#### Scenario: Shelved task keeps its date
- **GIVEN** today is 2026-12-05 and the open shelved task `- [ ] a 📅 2026-12-03 [shelved::yes]`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line stays unchanged

#### Scenario: Overdue subtask
- **GIVEN** today is 2026-12-05 and the open subtask `  - [ ] b 📅 2026-12-04`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the subtask becomes `  - [ ] b 📅 2026-12-05 [postponed::1]`

#### Scenario: Completed tasks are not postponed
- **GIVEN** today is 2026-12-05 and the task `- [x] a 📅 2026-12-03 ✅ 2026-12-03`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line is unchanged

#### Scenario: Date change while open
- **GIVEN** the view is open on 2026-12-05 and the task `- [ ] a 📅 2026-12-05`
- **WHEN** the date changes to 2026-12-06
- **THEN** the line becomes `- [ ] a 📅 2026-12-06 [postponed::1]`

#### Scenario: Without the view
- **GIVEN** today is 2026-12-05, the open task `- [ ] a 📅 2026-12-03` and the Quiet Tasks view is not open
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] a 📅 2026-12-05 [postponed::2]`

#### Scenario: Date change without the view
- **GIVEN** Obsidian runs on 2026-12-05 with the task `- [ ] a 📅 2026-12-05` and the Quiet Tasks view is not open
- **WHEN** the date changes to 2026-12-06
- **THEN** within a minute the line becomes `- [ ] a 📅 2026-12-06 [postponed::1]`

#### Scenario: Notice
- **GIVEN** today is 2026-12-05 and the open tasks `- [ ] a 📅 2026-12-03` and `- [ ] b 📅 2026-12-04`
- **WHEN** Obsidian starts
- **THEN** a notice says "Moved 2 overdue tasks to today"

#### Scenario: No notice without overdue tasks
- **GIVEN** no open task is overdue
- **WHEN** Obsidian starts or the date changes
- **THEN** no notice is shown

#### Scenario: Not undoable
- **GIVEN** overdue tasks were postponed when the view opened and nothing else was changed
- **THEN** the header shows no "Undo" button and Ctrl+Z changes nothing

#### Scenario: Proposed time is dropped
- **GIVEN** today is 2026-12-22 and the open task `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line becomes `- [ ] a 📅 2026-12-22 [postponed::1]`

#### Scenario: Chosen time is kept
- **GIVEN** today is 2026-12-22 and the open task `- [ ] b 📅 2026-12-21 ⏰ 15:00`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line becomes `- [ ] b 📅 2026-12-22 ⏰ 15:00 [postponed::1]`

### Requirement: Next occurrence of repeating tasks

Completing (not failing) a repeating task SHALL insert a new open copy right after it, with the
next date computed from the task's date (or today if it has none) by its repeat rule. The copy SHALL
keep the title, time, repeat rule, priority, manual order, tags, note and subtasks (subtasks reset
to open, without dates). A proposed time SHALL NOT be copied. No copy SHALL be created if an open sibling with the same title, date and
repeat rule already exists, so reopening and completing again does not create duplicates.

#### Scenario: Complete a weekly task
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week`
- **THEN** the list contains `- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05` followed by `- [ ] Review 📅 2026-12-12 🔁 every week`

#### Scenario: No duplicate on repeated completion
- **WHEN** the user reopens and completes the same task again
- **THEN** still only one open copy dated 2026-12-12 exists

#### Scenario: Copy keeps the attributes
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review #work 📅 2026-12-05 ⏰ 09:00 🔁 every week [important::yes] [order::2]` with the note `  > agenda` and the completed subtask `  - [x] Notes ✅ 2026-12-05`
- **THEN** the copy `- [ ] Review #work 📅 2026-12-12 ⏰ 09:00 🔁 every week [important::yes] [order::2]` is inserted after it, with the note `  > agenda` and the open subtask `  - [ ] Notes`

#### Scenario: Undated repeating task
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Water plants 🔁 every day`
- **THEN** the next occurrence is dated 2026-12-06

#### Scenario: Failing does not repeat
- **WHEN** the user marks `- [ ] Review 📅 2026-12-05 🔁 every week` as failed
- **THEN** no new copy is created

#### Scenario: Postponed count not copied
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week [postponed::2]`
- **THEN** the copy is written without the postponed field

#### Scenario: Proposed time not copied
- **GIVEN** today is 2026-12-21
- **WHEN** the user completes `- [ ] Review 📅 2026-12-21 ⏰ 10:10 🔁 every week [proposed::yes]`
- **THEN** the copy is `- [ ] Review 📅 2026-12-28 🔁 every week`
