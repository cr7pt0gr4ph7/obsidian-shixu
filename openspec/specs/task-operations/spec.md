# task-operations Specification

## Purpose

Defines what happens to tasks and their list files when the user adds, edits, completes, fails,
reschedules, moves, reorders or deletes tasks, including the postponed counter, automatic
postponing of overdue tasks, batch actions and undo.

## Requirements

### Requirement: Adding a task

Adding a task SHALL parse the entered text with quick-add parsing, append the new open task to the
end of the chosen list (or to the subtasks of a parent task) and save the list. Values recognized
in the text SHALL take precedence over the values given by the dialog or the context; tags from
both SHALL be combined. A top-level task added without the "New task" dialog's fields SHALL also get
the list's defaults for new tasks (see task-lists "List defaults in the frontmatter"): the default
date if neither the text nor the context gives a date and the context is not "Unscheduled", and the
default tags in addition to its other tags, without repeating a tag the task already has (ignoring
case). A task added from the "New task" dialog SHALL get the values its fields show (see
new-task-dialog "List defaults in the dialog"). If a start date later than the date is given, the
two SHALL be swapped. Subtasks given with the task (from the "New task" dialog) SHALL be saved with
it in the same change, each parsed with quick-add parsing.

#### Scenario: Parsed values win
- **GIVEN** today is 2026-12-05
- **WHEN** the user adds `Call Anna tomorrow` with the dialog's date set to 2026-12-10
- **THEN** the task `Call Anna` is saved with the date 2026-12-06

#### Scenario: Start after date
- **WHEN** a task is added with start date 2026-12-10 and date 2026-12-08
- **THEN** it is saved with `🛫 2026-12-08 📅 2026-12-10`

#### Scenario: Appended to the end of the list
- **GIVEN** the list `Home` contains `- [ ] a` and `- [ ] b`
- **WHEN** the user adds `c` to `Home`
- **THEN** the file lists `a`, `b`, `c` and `c` is open

#### Scenario: Added as a subtask
- **GIVEN** the task `p` with the subtask `x`
- **WHEN** the user adds the subtask `y` to `p`
- **THEN** `  - [ ] y` is written after `  - [ ] x`

#### Scenario: Tags combined
- **WHEN** the user adds `Plan trip #travel` with `#family` in the dialog's tags input
- **THEN** the task has the tags `#family` and `#travel`

#### Scenario: Context values without parsed values
- **GIVEN** the dialog's date is 2026-12-10 and its priority "Important"
- **WHEN** the user adds `Call Anna`
- **THEN** the task is saved with the date 2026-12-10 and as important

#### Scenario: List defaults without the dialog
- **GIVEN** today is 2026-12-18 and the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the text `Buy stamps` is added to `Errands` without the dialog and without a date from the context
- **THEN** `- [ ] Buy stamps #out 📅 2026-12-18` is appended to `Errands.md`

#### Scenario: Typed date wins over the list default
- **GIVEN** today is 2026-12-18 and the list `Errands` has `default-date: today`
- **WHEN** the text `Buy stamps tomorrow` is added to `Errands` without the dialog
- **THEN** the task `Buy stamps` is saved with the date 2026-12-19

#### Scenario: Context date wins over the list default
- **GIVEN** the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the text `Buy stamps` is added to `Errands` without the dialog with the context date 2026-12-22
- **THEN** the task is saved with the date 2026-12-22 and the tag `#out`

#### Scenario: Default tag already typed
- **GIVEN** the list `Errands` has `default-tags: [out, errand]`
- **WHEN** the text `Buy stamps #Out` is added to `Errands` without the dialog
- **THEN** the task has the tags `#Out` and `#errand`

### Requirement: Editing a task

Changing a task's title, note, dates, time, repeat rule, priority or tags SHALL save the list file.
An empty title SHALL be ignored and the old title kept.

#### Scenario: Empty title
- **WHEN** the user clears a task's title and leaves the field
- **THEN** the task keeps its previous title

#### Scenario: Edits are saved to the file
- **WHEN** the user changes a task's time to 14:00 and adds the tag `#call` in the detail drawer
- **THEN** the task's line in the list file contains `#call` and `⏰ 14:00`

#### Scenario: Note saved to the file
- **WHEN** the user enters the note `bring receipt` for the task `a`
- **THEN** the list file contains `  > bring receipt` below `a`

### Requirement: Quick add in an edited title

What quick add reads in a title edited in a task row (see quick-add-parsing "Editing a title") SHALL change the task
together with its title, as one undo step. A date, deadline, time, repeat rule or estimate SHALL replace the task's own;
important and urgent SHALL be switched on; tags, people waited for, blockers and links SHALL be added to those the task
has. Everything else SHALL stay. A date SHALL count as postponing like any other new date and take a shelved task off
the shelf, and a person added SHALL set the waiting status (see waiting-for "Waiting status from the waiting actions"). A
blocker named by its title SHALL be looked up as for a new task, leaving out the task itself, the tasks it is in and
tasks that wait for it.

#### Scenario: Values replaced and added
- **GIVEN** today is 2026-12-05 and the task `- [ ] Report #work 📅 2026-12-05 ⏰ 09:00`
- **WHEN** the user changes its title to `Report tomorrow important #home`
- **THEN** the task is titled `Report`, dated 2026-12-06, still timed 09:00, important, and tagged `work` and `home`

#### Scenario: One undo step
- **GIVEN** the title `Report` was changed to `Report draft #home blocked by [[Plan slides]]`
- **WHEN** the user presses Ctrl+Z
- **THEN** the title, the tags and the blockers are as before, and `Plan slides` has no new block id

#### Scenario: Shelved task gets a date
- **WHEN** the user adds `tomorrow` at the end of the title of a shelved task
- **THEN** the task is dated tomorrow and no longer shelved

#### Scenario: No circular blocker
- **GIVEN** the task `Plan slides` is blocked by `Report`
- **WHEN** the user changes the title `Report` to `Report blocked by [[Plan slides]]`
- **THEN** `Plan slides` is not found, as in the "New task" dialog for a title no task has

### Requirement: Completing, failing and reopening

Clicking the circle of a task that counts as open (see task-statuses "Status types") SHALL complete
it, whatever its status: it SHALL set the first status of the type Completed (`[x]`) and its completion date to today, or to the
date the user chose when completing it on another day (see task-detail "Completing on another
day"). Marking a task that counts as open as failed SHALL set the first status of the type Failed (`[-]`) and its failure date to today, or
to the date the user chose (see task-detail "Failing on another day or with a note").
Toggling a completed or failed task SHALL reopen it: it SHALL set the status `open` and remove the
completion date.

#### Scenario: Complete a task
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [ ] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

#### Scenario: Reopen a failed task
- **WHEN** the user reopens `- [-] a ❌ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

#### Scenario: Mark as failed
- **GIVEN** today is 2026-12-05
- **WHEN** the user marks `- [ ] a` as failed
- **THEN** the line becomes `- [-] a ❌ 2026-12-05`

#### Scenario: Reopen a completed task
- **WHEN** the user clicks the circle of `- [x] a ✅ 2026-12-05`
- **THEN** the line becomes `- [ ] a`

#### Scenario: Complete a task in progress
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [/] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

#### Scenario: Complete a task with an unknown box
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of `- [!] a`
- **THEN** the line becomes `- [x] a ✅ 2026-12-05`

### Requirement: Completing with a note

A task completed with a completion note SHALL be completed as usual, on the chosen date, and keep the
note: a note of a single line SHALL be appended to the title as `<title> -> <note>`; a note of several
lines SHALL be added at the end of the task's note as a paragraph of its own that starts with `✅ `.
Empty lines around the completion note SHALL be ignored, and an empty one SHALL change neither title
nor note. The next occurrence of a repeating task SHALL NOT get the completion note, also not when the
task is reopened and completed again. Completion and note SHALL be one undo step. Reopening the task
SHALL keep the completion note. A task marked as failed with a note SHALL keep it in the same way, but
a paragraph in the task's note SHALL start with `❌ `.

#### Scenario: One line goes to the title
- **GIVEN** today is 2026-12-05
- **WHEN** `- [ ] Call Anna #work` is completed with the note `no answer`
- **THEN** the line becomes `- [x] Call Anna -> no answer #work ✅ 2026-12-05`

#### Scenario: Several lines go to the note
- **GIVEN** today is 2026-12-05
- **WHEN** `- [ ] Call Anna` with the note line `  > agenda` is completed with the note `no answer` and, on a second line, `try again on Monday`
- **THEN** the title stays `Call Anna`, and the task's note is `agenda`, an empty line, `✅ no answer` and `try again on Monday`

#### Scenario: Several lines on a failed task
- **WHEN** `- [ ] Call Anna` is marked as failed with the note `no answer` and, on a second line, `number is wrong`
- **THEN** the task's note is `❌ no answer` and `number is wrong`

#### Scenario: Next occurrence without the note
- **GIVEN** today is 2026-12-05
- **WHEN** `- [ ] Review 📅 2026-12-05 🔁 every week` is completed with the note `all fine`, reopened and completed again
- **THEN** the completed task is titled `Review -> all fine`, and there is one open copy `- [ ] Review 📅 2026-12-12 🔁 every week`

#### Scenario: One undo step
- **WHEN** a task is completed with a note and the user undoes it once
- **THEN** the task is open with its former title and note

### Requirement: Next occurrence of repeating tasks

Completing (not failing) a repeating task SHALL insert a new open copy right after it, with the
next date computed from the task's date (or today if it has none) by its repeat rule. The copy SHALL
keep the title, time, repeat rule, priority, manual order, tags, note and subtasks (subtasks reset
to open, with their priority and without dates). The copy of a multi-day task SHALL keep its length:
its start date SHALL be as many days before the new date as the completed task's was before its date. A proposed time SHALL NOT be copied. No copy SHALL be created if an open sibling with the same title, date and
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

#### Scenario: Multi-day task keeps its length
- **GIVEN** today is 2026-12-10
- **WHEN** the user completes `- [ ] Trip 🛫 2026-12-08 📅 2026-12-10 🔁 every week`
- **THEN** the copy is `- [ ] Trip 🛫 2026-12-15 📅 2026-12-17 🔁 every week`

#### Scenario: Subtasks keep their priority
- **GIVEN** today is 2026-12-05
- **WHEN** the user completes `- [ ] Review 📅 2026-12-05 🔁 every week` with the subtask `  - [x] Numbers 📅 2026-12-05 [important::yes] [urgent::yes] ✅ 2026-12-05`
- **THEN** the subtask of the copy is `  - [ ] Numbers [important::yes] [urgent::yes]`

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

### Requirement: Postponed counter

Each task SHALL count the days it was postponed in `[postponed::N]`. Moving a dated task to a later
date SHALL add the number of days between the old and the new date. Removing the date SHALL reset
the count to 0, and so SHALL giving a task a date that is today or earlier, unless that date is later
than its old date.

#### Scenario: Move to a later date
- **GIVEN** a task dated 2026-12-05 with `[postponed::1]`
- **WHEN** the user moves it to 2026-12-08
- **THEN** it is saved with `📅 2026-12-08 [postponed::4]`

#### Scenario: Move back to today
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-08 with `[postponed::4]`
- **WHEN** the user moves it to today
- **THEN** the postponed field is removed

#### Scenario: Remove the date
- **GIVEN** a task dated 2026-12-05 with `[postponed::4]`
- **WHEN** the user clears its date
- **THEN** the postponed field is removed

#### Scenario: Earlier future date keeps the count
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-10 with `[postponed::3]`
- **WHEN** the user changes its date to 2026-12-08 in the detail drawer
- **THEN** it is saved with `📅 2026-12-08 [postponed::3]`

#### Scenario: Later date in the past
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-01 with `[postponed::1]`
- **WHEN** the user changes its date to 2026-12-03 in the detail drawer
- **THEN** it is saved with `📅 2026-12-03 [postponed::3]`

#### Scenario: First date is not a postponement
- **GIVEN** today is 2026-12-05 and a task without a date
- **WHEN** the user gives it the date 2026-12-08
- **THEN** it is saved without a postponed field

### Requirement: Postponed counter on rescheduling

Rescheduling with a reschedule action (task menu, quick-date buttons of the
detail drawer, dropping on a date, batch "Today" / "Tomorrow") SHALL additionally reset the count
whenever the new date is not later than the old one or the task had no date.

#### Scenario: Reschedule earlier
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-10 with `[postponed::3]`
- **WHEN** the user drops it on the card of 2026-12-08
- **THEN** the postponed field is removed

#### Scenario: Reschedule later
- **GIVEN** a task dated 2026-12-05 with `[postponed::1]`
- **WHEN** the user chooses "Tomorrow" in the task menu on 2026-12-05
- **THEN** it is saved with `📅 2026-12-06 [postponed::2]`

#### Scenario: Reschedule an undated task
- **GIVEN** an undated task with `[postponed::2]`
- **WHEN** the user drops it on the card of 2026-12-08
- **THEN** it is saved with `📅 2026-12-08` and without the postponed field

#### Scenario: Batch reschedule earlier
- **GIVEN** today is 2026-12-05 and a task dated 2026-12-10 with `[postponed::3]`
- **WHEN** the user moves it to "Today" with a batch action
- **THEN** the postponed field is removed

### Requirement: Automatic postponing of overdue tasks

With the setting "Move overdue tasks to today" on (the default), when Quiet Tasks first loads the task
lists after Obsidian starts and when the date changes while Obsidian is running, whether or not the
Quiet Tasks view is open, every open task (including subtasks) whose date is before today, except shelved,
blocked and waiting tasks (see the capabilities `task-dependencies` and `waiting-for`) and day-off
tasks (see planning-boards, "Days off"), SHALL get today's date, and the number of days from its date
up to yesterday that are not days off SHALL be added to its postponed count.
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

#### Scenario: Blocked task keeps its date
- **GIVEN** today is 2026-12-05, the open task `- [ ] a ^a1` and the open task `- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]` in the list `Work`
- **WHEN** Obsidian starts
- **THEN** the line of `b` stays unchanged

#### Scenario: Unblocked task is postponed again
- **GIVEN** today is 2026-12-05, the completed task `- [x] a ✅ 2026-12-04 ^a1` and the open task `- [ ] b 📅 2026-12-03 [blockedBy::[[Work#^a1]]]` in the list `Work`
- **WHEN** Obsidian starts
- **THEN** the line of `b` becomes `- [ ] b 📅 2026-12-05 [postponed::2] [blockedBy::[[Work#^a1]]]`

#### Scenario: Waiting task keeps its date
- **GIVEN** today is 2026-12-05 and the open task `- [ ] a 📅 2026-12-03 [waiting::[[Alice]]] [since::2026-12-01]`
- **WHEN** Obsidian starts
- **THEN** the line stays unchanged

#### Scenario: Day-off task keeps its date
- **GIVEN** today is 2026-12-21, the day-off tag is `off` and the open task `- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16`
- **WHEN** Obsidian starts
- **THEN** the line stays unchanged

#### Scenario: Days off are not counted
- **GIVEN** today is 2026-12-28, the day-off tag is `off`, and the open tasks `- [ ] a 📅 2026-12-18` and `- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-27`
- **WHEN** Obsidian starts
- **THEN** the first line becomes `- [ ] a 📅 2026-12-28 [postponed::1]`

#### Scenario: Date change during days off
- **GIVEN** Obsidian runs on 2026-12-19, the day-off tag is `off`, with `- [ ] a 📅 2026-12-19 [postponed::1]` and `- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-27`
- **WHEN** the date changes to 2026-12-20
- **THEN** within a minute the first line becomes `- [ ] a 📅 2026-12-20 [postponed::1]`

#### Scenario: Rest weekdays are counted
- **GIVEN** today is Monday 2026-12-21, "Rest days" has Saturday and Sunday, and the open task `- [ ] a 📅 2026-12-18`
- **WHEN** Obsidian starts
- **THEN** the line becomes `- [ ] a 📅 2026-12-21 [postponed::3]`

#### Scenario: Proposed time is dropped
- **GIVEN** today is 2026-12-22 and the open task `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line becomes `- [ ] a 📅 2026-12-22 [postponed::1]`

#### Scenario: Chosen time is kept
- **GIVEN** today is 2026-12-22 and the open task `- [ ] b 📅 2026-12-21 ⏰ 15:00`
- **WHEN** the user opens the Quiet Tasks view
- **THEN** the line becomes `- [ ] b 📅 2026-12-22 ⏰ 15:00 [postponed::1]`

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
- **GIVEN** today is 2026-12-21, "Move overdue tasks to today" is off, and a preview proposes 09:00 for `- [ ] a 📅 2026-12-18`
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

### Requirement: Moving tasks between lists

The user SHALL be able to move a task (with its subtasks and note) to another list from the task
menu ("Move to list…"), the detail drawer's list selector, by dropping it on a list in the sidebar,
a list section or a kanban column, or with the batch action "Move to". A moved task SHALL be appended
at the end of the target list's top-level tasks unless it is dropped onto a task row or between two
rows of a list (see "Manual order within lists" and task-rows "Drop indicators").

#### Scenario: Drop on a sidebar list
- **WHEN** the user drags a task onto the list `Home` in the sidebar
- **THEN** the task is removed from its list file, appended to `Home.md` and a notice confirms the move

#### Scenario: Move with the task menu
- **WHEN** the user chooses "Move to list…" in the menu of a task with a note and subtasks and picks `Home`
- **THEN** the task, its note and subtasks are removed from their list file and appended to the top-level tasks of `Home.md`

#### Scenario: Move with the drawer's list selector
- **WHEN** the user picks `Home` in the list pill of the detail drawer
- **THEN** the task is appended to `Home.md`

#### Scenario: Drop on a list section or column
- **WHEN** the user drops a task on the `Home` section of "All" or the `Home` column of the kanban board
- **THEN** the task is appended to `Home.md`

#### Scenario: Drop on a task row of another list
- **GIVEN** `Home` contains `a` and `b`
- **WHEN** the user drops a task of `Work` on the row of `b`
- **THEN** the task is placed between `a` and `b` in `Home.md`

#### Scenario: Batch move
- **WHEN** the user selects two tasks and picks `Home` in "Move to"
- **THEN** both tasks are appended to `Home.md`

### Requirement: Manual order within lists

In the list boards, dropping a top-level task onto a task row SHALL move it right before that task
(in the same or another list), and dropping it on the end zone below a list's open tasks SHALL move it to
the end of that list. Both SHALL switch the sort mode to "Manual". A task SHALL NOT be dropped onto
itself or one of its own subtasks.

#### Scenario: Reorder within a list
- **GIVEN** the list contains a, b, c in this order and the sort mode is "Priority first"
- **WHEN** the user drags c onto a
- **THEN** the file lists c, a, b and the sort mode is "Manual"

#### Scenario: Move to the end
- **GIVEN** the list contains a, b, c
- **WHEN** the user drops a on the end zone below the list's open tasks
- **THEN** the file lists b, c, a and the sort mode is "Manual"

#### Scenario: Drop onto itself
- **WHEN** the user drops a task onto its own row
- **THEN** nothing changes

#### Scenario: Drop onto own subtask
- **GIVEN** the task `p` with the subtask `c`
- **WHEN** the user drops `p` onto the row of `c`
- **THEN** nothing changes

### Requirement: Manual order within a day

In "My day" and "My week", dropping a task onto another open task of the same day SHALL place it
before that task, and dropping it onto the day card SHALL place it at the end of that day. An open
task of another day, or a shelved task, dropped onto an open task of a day card SHALL be rescheduled
to that day as a drop on the card does (with its notice; for a completed task see "Dropping a completed task on a
day") and placed before that task, undoable in one
step. A task dropped elsewhere in a day card's body is placed between two of its open tasks in the same
way (see task-rows "Drop indicators"). A subtask dropped on the card or in its body SHALL become a top-level task
of the day in that place, right after the top-level task it belonged to in the file. The day's open tasks SHALL then be numbered 1..n in the new order with `[order::n]`, only tasks
whose number changed SHALL be rewritten, and the sort mode SHALL switch to "Manual".

#### Scenario: Reorder a day
- **GIVEN** today's open tasks are shown as a, b, c
- **WHEN** the user drags c onto a
- **THEN** c gets `[order::1]`, a `[order::2]`, b `[order::3]` and the day is shown as c, a, b

#### Scenario: Drop on the day card
- **GIVEN** today's open tasks are shown as a, b, c
- **WHEN** the user drops a on today's card
- **THEN** b gets `[order::1]`, c `[order::2]`, a `[order::3]` and the day is shown as b, c, a

#### Scenario: Only changed numbers rewritten
- **GIVEN** today's open tasks a `[order::1]`, b `[order::2]` and c `[order::3]`
- **WHEN** the user drags c onto b
- **THEN** a keeps `[order::1]` unchanged, c gets `[order::2]` and b `[order::3]`

#### Scenario: In My week
- **GIVEN** Wednesday's open tasks are shown as a, b in "My week"
- **WHEN** the user drags b onto a
- **THEN** b gets `[order::1]`, a `[order::2]` and the sort mode is "Manual"

#### Scenario: Drop on a task of another day
- **GIVEN** today's open tasks are shown as a, b and tomorrow's as c
- **WHEN** the user drags c onto b
- **THEN** c is planned for today, a gets `[order::1]`, c `[order::2]`, b `[order::3]`, the day is shown as a, c, b and the notice says it was rescheduled to today

#### Scenario: Undo a drop on a task of another day
- **GIVEN** tomorrow's task c was dropped onto today's task b
- **WHEN** the user undoes once
- **THEN** c is planned for tomorrow again and no task of today has a changed `[order::n]`

#### Scenario: Subtask in a gap of a day card
- **GIVEN** "My day" with today's task q and tomorrow's task p with the subtask s
- **WHEN** the user drops s below q in today's card
- **THEN** s is a top-level task right after p in its list, due today and placed after q, and one undo makes it a subtask of p again

### Requirement: Manual order of subtasks

On every board, a dragged subtask dropped onto another subtask SHALL be placed before it (on the upper
half of its line) or after it (on the lower half), under that subtask's parent, and a subtask dropped onto
a top-level task row's line SHALL become the last subtask of that task: on the right half of the line
where "Drop on the right half to make a subtask" applies (the left half then makes it a
top-level task, see "Making a task a subtask by drag and drop"), else on the whole line. Dropped elsewhere
among a task's shown subtasks, it SHALL be placed between two of them (see task-rows "Drop indicators").
The parent can be the same task, another task or a task in another list; the subtask keeps its own
subtasks, note and attributes. The parent it lands in SHALL be expanded, and for a completed subtask
also the parent's completed subtasks. A subtask SHALL NOT be dropped into its own subtasks, and the
move SHALL be undoable in one step. Top-level tasks dropped on rows keep their list and day order
behavior, except on the right half of a top-level task's line (see "Making a task a subtask by drag and
drop") and among the shown subtasks of a task (see "Dropping a task among subtasks"). A subtask SHALL NOT
become a top-level task of a list by drag and drop, except on the left half of a top-level task's line: end zones,
list sections, kanban columns and lists in the sidebar SHALL NOT accept it (the task menu and
the drawer's list selector still move it to a list). Dropped on what is not a list, such as a day or a quadrant,
it becomes a top-level task there (see "Drops that set what a card stands for").

#### Scenario: Reorder subtasks of a task
- **GIVEN** today's task p with the subtasks a, b, c
- **WHEN** the user drags c onto a
- **THEN** p's subtasks are written and shown as c, a, b

#### Scenario: Move a subtask to another task
- **GIVEN** today's tasks p with the subtasks a, b and q with the subtask x, both expanded
- **WHEN** the user drags a onto x
- **THEN** p keeps the subtask b and q has the subtasks a, x

#### Scenario: Drop a subtask on a task
- **GIVEN** today's tasks p with the subtask a and q in another list, without subtasks
- **WHEN** the user drags a onto q
- **THEN** a is written under q in q's list, removed from p's list, and q is expanded

#### Scenario: Drop a completed subtask on a task
- **GIVEN** today's tasks p with the completed subtask a, shown, and q with the open subtask x, collapsed
- **WHEN** the user drags a onto q
- **THEN** q's subtasks and its completed subtasks are expanded, showing x and a

#### Scenario: Not into its own subtasks
- **GIVEN** today's task p with the subtask a, which has the subtask a1
- **WHEN** the user drags a onto a1
- **THEN** nothing changes

#### Scenario: In a list board
- **GIVEN** the list `Home` shows p with the subtasks a, b, and q
- **WHEN** the user drags b onto a, then a onto q
- **THEN** `Home.md` lists p with the subtask b, then q with the subtask a

#### Scenario: Not to the top level
- **GIVEN** the list `Home` shows p with the subtask a, and the list `Work` in the sidebar
- **WHEN** the user drags a onto the end zone of `Home`, the section of `Home` or the list `Work`
- **THEN** no target is highlighted and nothing changes

#### Scenario: Undo a subtask move
- **GIVEN** a subtask was moved to another task by drag and drop
- **WHEN** the user undoes the last action
- **THEN** both tasks have their previous subtasks again

### Requirement: Making a task a subtask by drag and drop

On every board, where "Drop on the right half to make a subtask" applies (see settings
"Working with tasks"), the row of a top-level task SHALL be split in two halves while another task is dragged
over it (see task-rows "Drop area hints"). A task (a top-level task or a subtask) dropped anywhere on the
right half of the row SHALL become a subtask of that task, with its own subtasks, note and attributes,
also when that task is in another list: on the row's own line its last subtask, and among the row's shown
subtasks at the place marked there (see "Dropping a task among subtasks"). On the left half of the row's
line, a top-level task SHALL keep the line's current meaning (reordering within a list or day, moving to a
list or rescheduling, or the effect of the card around the row), and a subtask SHALL become a top-level task:
on a list board, the kanban column "All" included, right before that task in that task's list, on a day card
right after the top-level task it belonged to in its own list (rescheduled to that day and placed in the day's
order), and elsewhere as the card around the row does with a task dropped on it (see "Drops that set what a card
stands for"). The task a task lands in SHALL be expanded, and for a completed task also its
completed subtasks. A dragged batch selection SHALL be moved the same way, in display order, unless it holds
the task under the pointer; before its subtasks become top-level tasks, the dialog of task-rows "Dragging a
batch selection" SHALL ask. A task SHALL NOT be dropped into itself, and the move SHALL be undoable in one
step. Where the setting does not apply, the row is not split and the whole line keeps its current meaning.

#### Scenario: Drop on the right half
- **GIVEN** the list `Home` shows the tasks p with the subtask a, and q with a note
- **WHEN** the user drags q onto the right half of p's line
- **THEN** `Home.md` lists p with the subtasks a and q, q keeps its note, and p is expanded

#### Scenario: Anywhere on the right half
- **GIVEN** the list `Home` shows the tasks p and q
- **WHEN** the user drags q onto the right half of p's row, outside its line
- **THEN** q is the last subtask of p

#### Scenario: Subtask on the left half
- **GIVEN** the list `Home` shows p with the subtask a, and q
- **WHEN** the user drags a onto the left half of q's line
- **THEN** a is a top-level task right before q, and no dialog is shown

#### Scenario: Subtask on the left half in My day
- **GIVEN** "My day" shows today's task q and tomorrow's task p with the subtask a, all in `Home`
- **WHEN** the user drags a onto the left half of q's line
- **THEN** a is a top-level task right after p in `Home.md`, planned for today and placed before q in today's order

#### Scenario: Drop on the left half
- **GIVEN** the list `Home` shows the tasks p and q
- **WHEN** the user drags q onto the left half of p's line
- **THEN** q is placed before p and stays a top-level task

#### Scenario: Into a task of another list
- **GIVEN** today's task p in the list `Home` and today's task q in the list `Work`
- **WHEN** the user drags q onto the right half of p's line in "My day"
- **THEN** q is written under p in `Home.md` and removed from `Work.md`

#### Scenario: Batch selection on the right half
- **GIVEN** batch mode with the tasks q and r selected, and the task p not selected
- **WHEN** the user drags q onto the right half of p's line
- **THEN** q and r become the last subtasks of p, in that order, and batch mode stays on

#### Scenario: Setting off
- **GIVEN** "Drop on the right half to make a subtask" is "Off"
- **WHEN** the user drags q onto the right half of p's line in a list
- **THEN** q is placed before p and stays a top-level task
- **WHEN** the user drags a subtask onto the left half of p's line
- **THEN** it becomes the last subtask of p

#### Scenario: Undo nesting a task
- **GIVEN** a task was made a subtask by a drop on the right half of another task
- **WHEN** the user undoes the last action
- **THEN** both tasks are top-level tasks in their previous places again

#### Scenario: Subtask on a completed task
- **GIVEN** a list board shows p with the subtask a in `Home`, and the completed task q in `Work`
- **WHEN** the user drags a onto the left half of q's line
- **THEN** a is a top-level task right before q in `Work`

### Requirement: Drops that set what a card stands for

A task dropped on a card that stands for something SHALL get that: the priority of a matrix quadrant (matrix-board
"Changing priority by drag and drop"), the repeat rule of a column of "Recurring" (recurring-board "Dragging in
Recurring"), the person of a card of "Waiting for" (waiting-for "Dragging in Waiting for"), the day of a calendar day
or day card (planning-boards), a place on the shelf (planning-boards "Shelved tasks card"), or the goal of a goal card
(goals "Dropping tasks on a goal card"). A drop on the left half of a row's line in such a card SHALL do the same as a
drop on the card, and its hint SHALL name it (see task-rows "Drop area hints"). Except on day cards, which have a manual
order, the drop SHALL NOT place the task before that row and SHALL NOT switch the sort mode.

A subtask SHALL become a top-level task by such a drop, in its own list right after the top-level task it belonged to,
except on a goal card, which links it where it is. A task that already is what the card stands for SHALL stay
unchanged, without an undo step. Each drop SHALL be one undo step.

#### Scenario: Subtask on a card
- **GIVEN** the matrix sorted by priority shows the task `p` with the subtask `s`, and `q` in "Important, not urgent"
- **WHEN** the user drops `s` on the left half of the line of `q`
- **THEN** `s` is a top-level task right after `p`, important and not urgent, the sort mode is unchanged, and one undo makes it a subtask of `p` again

#### Scenario: Selection with subtasks
- **GIVEN** batch mode in the matrix with a subtask and a task selected
- **WHEN** the user drops them on another quadrant
- **THEN** the dialog of task-rows "Dragging a batch selection" asks first; after going ahead both are top-level tasks with the quadrant's priority

### Requirement: Dropping a completed task on a day

A completed task dropped on a day SHALL be completed on that day: its completion date SHALL become that day, so the
task appears there, with the notice "Completion date set to <date>". On the day cards of "My day" and "My week", in the
timeline, in "Schedule" and on "My day" in the sidebar its planned
dates SHALL move to that day as well, keeping the length of a multi-day task; in "My month" they SHALL stay. A
completed task dropped there on a day it is on already, by its planned dates or its completion date, SHALL stay
unchanged; in the timeline and "Schedule" only its time SHALL change. A completed task without a date, a start date and a deadline SHALL only get the new
completion date (and in the timeline and "Schedule" the time), and no date. A completed task has no place in the manual order of a day, so it is not put
before the row it was dropped on. It SHALL NOT be counted as postponed.

A day after today SHALL be refused, as the task can't have been completed then: nothing changes and the notice "A
completed task can't move to a later day" is shown. Of a dropped batch selection with open tasks, the completed tasks
SHALL stay unchanged there while the open ones are rescheduled.

#### Scenario: Earlier day in My week
- **GIVEN** the task `c 📅 2026-12-05 ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it on the card of 2026-12-03
- **THEN** it reads `📅 2026-12-03 ✅ 2026-12-03`, the card of that day shows it, the notice reads "Completion date set to 2026-12-03", and one undo restores it

#### Scenario: Later day
- **WHEN** the user drops a completed task on tomorrow's card
- **THEN** nothing changes and the notice "A completed task can't move to a later day" is shown

#### Scenario: My month
- **GIVEN** the task `c 📅 2026-12-05 ✅ 2026-12-05` in "My month"
- **WHEN** the user drops it on 2026-12-03
- **THEN** it reads `📅 2026-12-05 ✅ 2026-12-03` and is shown on 2026-12-03, and on 2026-12-05 as completed on another day

#### Scenario: Day it was completed on
- **GIVEN** the task `c 📅 2026-12-03 ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it from the card of 2026-12-03 on that of 2026-12-05
- **THEN** it is unchanged

#### Scenario: Hour of the day it was completed on
- **GIVEN** the task `c 📅 2026-12-03 ⏰ 09:00 ✅ 2026-12-05` in the timeline
- **WHEN** the user drags it on 2026-12-05 to 14:00
- **THEN** it reads `📅 2026-12-03 ⏰ 14:00 ✅ 2026-12-05`

#### Scenario: Selection with completed tasks
- **GIVEN** batch mode in "My day" with an open and a completed task of today selected
- **WHEN** the user drops them on tomorrow's card
- **THEN** the open task is rescheduled to tomorrow and the completed one is unchanged

#### Scenario: Multi-day task
- **GIVEN** the completed task `c 🛫 2026-12-04 📅 2026-12-05 ✅ 2026-12-05`
- **WHEN** the user drops it on the card of 2026-12-02 in "My week"
- **THEN** it reads `🛫 2026-12-01 📅 2026-12-02 ✅ 2026-12-02`

#### Scenario: Completed task without a date
- **GIVEN** the task `c ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it on the card of 2026-12-03
- **THEN** it reads `✅ 2026-12-03` without a `📅` date, and the card of that day shows it

### Requirement: Notice of the switch to manual sorting

When a drag or a keyboard move switches the sort mode to "Manual", the notice "Sort mode: Manual" SHALL be shown. No
notice SHALL be shown when the sort mode is "Manual" already.

#### Scenario: Drop that switches
- **GIVEN** a list sorted by priority
- **WHEN** the user drops a task on the row of another one, then a second task
- **THEN** the sort mode is "Manual" and the notice "Sort mode: Manual" was shown once

### Requirement: Dropping a task among subtasks

On every board, a top-level task dragged among the shown subtasks of an expanded task SHALL be placed there
as a dragged subtask is (see "Manual order of subtasks" and task-rows "Drop indicators"): on a subtask's
line before it (upper half) or after it (lower half), and elsewhere in the expanded task outside its own
line between two of the shown subtasks. It SHALL become a subtask of that task at the marked place, with its
own subtasks, note and attributes (also a day order, a shelf or a date, which take effect again if it
becomes a top-level task again), also when the task is in another list. The task SHALL be expanded, as for a
moved subtask, and the move SHALL be undoable in one step. A dragged batch selection with top-level tasks
SHALL be placed there the same way. A task SHALL NOT be dropped among its own subtasks.

#### Scenario: Top-level task on a subtask
- **GIVEN** the list `Home` shows p with the subtasks x and y, expanded, and the task q with a note
- **WHEN** the user drags q onto the upper half of y's line
- **THEN** p's subtasks are x, q and y, and q keeps its note

#### Scenario: From another list
- **GIVEN** the expanded task p in `Home` with the subtask x, and the task w in `Work`
- **WHEN** the user drags w onto x
- **THEN** w is written before x under p in `Home.md` and removed from `Work.md`; undo puts it back in one step

#### Scenario: Selection among subtasks
- **GIVEN** batch mode with the subtask s of p and the top-level task b selected, and the expanded task q with the subtask r
- **WHEN** the user drags s onto the upper half of r's line
- **THEN** q's subtasks are s, b and r, and batch mode stays on

#### Scenario: Not among its own subtasks
- **GIVEN** the expanded task p with the subtasks x and y
- **WHEN** the user drags p onto y
- **THEN** nothing changes

### Requirement: Moving a subtask to a new task

"Move to new task" SHALL move a subtask into a new top-level task, inserted in the same list right
after the top-level task the subtask belongs to. The new task SHALL copy the title, status, dates,
deadline, time, repeat rule, priority, shelf, postponed count, order, tags, goals and note of the
subtask's parent. It SHALL NOT copy the parent's id, block id, created date (set as for a new task),
subtasks, estimate, spent time, links, blockers and the people it waits for; the moved subtask SHALL be its only subtask and keep its own subtasks and note. The move
SHALL be one undo step. Until the user keeps the new task, cancelling SHALL put the subtask back
under its parent at its old position and remove the new task; the file SHALL then read as before
the move when nothing else changed it in between.

#### Scenario: Move a subtask to a new task
- **GIVEN** the tasks p (important, dated 2026-12-05, tagged `#work`) with the subtasks a, b, and q
- **WHEN** the user moves b to a new task
- **THEN** the list reads p with the subtask a, a new task p (important, dated 2026-12-05, tagged
  `#work`) with the subtask b, and q

#### Scenario: What the new task does not copy
- **GIVEN** the task `- [ ] p [goal::[[Ship v2]]] [estimate::2h] [spent::30m] [link::[[Note]]] [waiting::[[Alice]]]` with the subtask b
- **WHEN** the user moves b to a new task
- **THEN** the new task is `- [ ] p [goal::[[Ship v2]]]` with the subtask b, and the first p is unchanged but for b

#### Scenario: Move a nested subtask
- **GIVEN** the task p with the subtask a, which has the subtask a1, and the task q
- **WHEN** the user moves a1 to a new task
- **THEN** a new task a with the subtask a1 is inserted between p and q

#### Scenario: Cancel moving a subtask to a new task
- **GIVEN** the user moved b, the second of the subtasks a, b, c of p, to a new task
- **WHEN** the user cancels it
- **THEN** p has the subtasks a, b, c again and the new task is gone

### Requirement: Shared day order and reset

A task SHALL have one
order value shared by every day it appears on. The "Reset manual order" button and the menu item of
the same name on a day header SHALL remove the order field from that day's tasks; the button SHALL
only be shown, and the menu item only be enabled, while the day has ordered tasks.

#### Scenario: Reset the order
- **WHEN** the user clicks "Reset manual order" on that day
- **THEN** the `[order::n]` fields are removed from the day's tasks

#### Scenario: Order shared by a multi-day task
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10 [order::1]`
- **THEN** it uses the position 1 on December 8, 9 and 10

#### Scenario: Reset from the day menu
- **WHEN** the user chooses "Reset manual order" in the menu of a day header with ordered tasks
- **THEN** the `[order::n]` fields are removed from that day's tasks

#### Scenario: Nothing to reset
- **GIVEN** no task of the day has an order field
- **THEN** the day shows no "Reset manual order" button and the menu item is disabled

### Requirement: Shelving tasks

A top-level task SHALL be put on the shelf by marking it shelved, and taken off it by removing the
mark. Shelving and unshelving SHALL change nothing else about the task: its date, start date, time,
repeat rule, priority, postponed count, order, tags, notes and subtasks stay as they are. Both
SHALL be one undo step, also for several tasks at once.

Moving a shelved task to a day ("Move to today", "Move to tomorrow", "Postpone one week", the
batch bar's "Today" and "Tomorrow", the detail drawer's quick date buttons, or dropping it on a
day) SHALL also take it off the shelf. Moved to the date it already has, only the shelved mark is
removed and the postponed count stays. Typing a new date in the detail drawer keeps it shelved.

#### Scenario: Shelving keeps the date
- **GIVEN** the task `- [ ] a 📅 2026-12-03 ⏰ 09:00 [important::yes] [postponed::2]`
- **WHEN** the user moves it to the shelf and then out of it again
- **THEN** the line is first `- [ ] a 📅 2026-12-03 ⏰ 09:00 [important::yes] [shelved::yes] [postponed::2]` and then the original line again

#### Scenario: Moving to a day unshelves
- **GIVEN** today is 2026-12-05 and the shelved task `- [ ] a 📅 2026-12-03 [shelved::yes] [postponed::1]`
- **WHEN** the user chooses "Move to tomorrow"
- **THEN** the line becomes `- [ ] a 📅 2026-12-06 [postponed::4]`

#### Scenario: Dropped on its own day
- **GIVEN** the shelved task `- [ ] a 📅 2026-12-06 [shelved::yes] [postponed::2]` in "My day"
- **WHEN** the user drags it from "Shelved tasks" onto tomorrow's card
- **THEN** the line becomes `- [ ] a 📅 2026-12-06 [postponed::2]` and `a` is shown on tomorrow's card

#### Scenario: Typed date keeps the shelf
- **WHEN** the user types a new date for a shelved task in the detail drawer
- **THEN** the task stays shelved

#### Scenario: Undo shelving
- **WHEN** the user moves a task to the shelf and then undoes
- **THEN** the task is no longer shelved

### Requirement: Deleting tasks

Deleting a task SHALL remove it with its subtasks and note from the list file, without asking for
confirmation, and show a "Deleted" notice. It SHALL be undoable.

#### Scenario: Delete from the menu
- **WHEN** the user chooses "Delete" in a task's menu
- **THEN** the task's lines are removed from the list file

#### Scenario: Delete with subtasks and note
- **GIVEN** the task `p` with the note `n` and the subtask `c`
- **WHEN** the user deletes `p`
- **THEN** the lines of `p`, `n` and `c` are removed without a confirmation and the notice "Deleted" is shown

#### Scenario: Undo a deletion
- **GIVEN** the user deleted a task
- **WHEN** the user clicks "Undo"
- **THEN** the task's lines are back in the list file

### Requirement: Duplicating tasks

"Duplicate" SHALL insert a copy of a task right after it: in the same list for a top-level task,
under the same parent for a subtask. The copy SHALL keep the title, tags, note, start date, date,
deadline, time, repeat rule, priority, shelf mark, day order, estimate, blockers, people waited for (with the waiting
date), goals and links of the task, and its subtasks with their nesting, order, notes and the same attributes. The
copy and all of its subtasks SHALL be open, without a completion date, without a block id, with a postponed count of 0
and without time spent, and SHALL get a created date as a newly created task does (see task-file-format "Created
date"). The original task SHALL NOT be changed and the detail drawer SHALL stay as it is. A notice SHALL read "Task
duplicated". Duplicating SHALL be one undo step.

When several tasks are duplicated together, each copy SHALL follow its own original and the notice SHALL report how
many tasks were duplicated; in batch mode the originals stay selected, the copies are not selected. A selected
subtask of a task that is selected too SHALL be copied once, as part of its parent's copy, and SHALL NOT be counted on
its own.

#### Scenario: Duplicate a task with subtasks
- **GIVEN** the list
  `- [ ] Pack #trip 📅 2026-12-24`, `  - [x] Passport ✅ 2026-12-20`, `  - [ ] Charger`, `- [ ] Other`
- **WHEN** the user duplicates `Pack`
- **THEN** the list reads
  `- [ ] Pack #trip 📅 2026-12-24`, `  - [x] Passport ✅ 2026-12-20`, `  - [ ] Charger`,
  `- [ ] Pack #trip 📅 2026-12-24`, `  - [ ] Passport`, `  - [ ] Charger`, `- [ ] Other`, and a notice reads "Task duplicated"

#### Scenario: Duplicate a completed task
- **WHEN** the user duplicates `- [x] Call Anna 📅 2026-12-05 ✅ 2026-12-06`
- **THEN** `- [ ] Call Anna 📅 2026-12-05` is inserted after it, and the completed task is unchanged
- **WHEN** the user duplicates `- [-] Gym ❌ 2026-12-06`
- **THEN** `- [ ] Gym` is inserted after it

#### Scenario: Duplicate keeps dates, time, repeat rule, priority and note
- **GIVEN** the task `- [ ] Review 🛫 2026-12-07 📅 2026-12-08 🗓️ 2026-12-10 ⏰ 09:00 🔁 every week [important::yes] [estimate::1h]` with the note line `> agenda`
- **WHEN** the user duplicates it
- **THEN** the line and its note line appear twice in the list, one after the other

#### Scenario: Duplicate drops the block id, the postponed count and the time spent
- **WHEN** the user duplicates `- [ ] Plan 📅 2026-12-10 [postponed::3] [spent::30m] ^plan`
- **THEN** `- [ ] Plan 📅 2026-12-10` is inserted after it, and the original keeps `[postponed::3] [spent::30m] ^plan`

#### Scenario: Duplicate keeps blockers, people waited for and goals
- **GIVEN** the list `- [ ] QA ^qa`, `- [ ] Ship [goal::[[Launch]]] [blockedBy::[[Home#^qa]]] [waiting::[[Alice]]] [since::2026-12-01]`
- **WHEN** the user duplicates `Ship`
- **THEN** the line of `Ship` appears twice, and both copies are blocked by `QA`, wait for Alice and count for the goal `Launch`

#### Scenario: Duplicate gets a created date
- **GIVEN** today is 2026-12-21 and the setting "Add creation date to new tasks" is on
- **WHEN** the user duplicates `- [ ] a ➕ 2026-12-01` with the subtask `  - [ ] b ➕ 2026-12-01`
- **THEN** `- [ ] a ➕ 2026-12-21` with the subtask `  - [ ] b ➕ 2026-12-21` is inserted after them

#### Scenario: Duplicate without created dates
- **GIVEN** the setting "Add creation date to new tasks" is off
- **WHEN** the user duplicates `- [ ] a ➕ 2026-12-01`
- **THEN** `- [ ] a` is inserted after it

#### Scenario: Duplicate a subtask
- **GIVEN** the task `p` with the subtasks `a` and `b`
- **WHEN** the user duplicates `a`
- **THEN** `p` has the subtasks `a`, `a`, `b`

#### Scenario: Duplicate a shelved task
- **WHEN** the user duplicates `- [ ] Read 📅 2026-12-05 [shelved::yes]`
- **THEN** the copy is shelved too and has the date 2026-12-05

#### Scenario: Duplicate a task with its selected subtask
- **GIVEN** batch mode with the task `p`, its subtask `s` and the task `b` selected
- **WHEN** the user clicks "Duplicate"
- **THEN** a copy of `p` with the subtask `s` follows `p`, a copy of `b` follows `b`, `p` still has one subtask `s`, and the notice reads "Duplicated 2 tasks"

#### Scenario: Duplicate only a selected subtask
- **GIVEN** batch mode with the task `p` and its subtasks `s` and `t`, and only `s` selected
- **WHEN** the user clicks "Duplicate"
- **THEN** `p` has the subtasks `s`, `s`, `t` and the notice reads "Duplicated 1 task"

#### Scenario: Undo a duplicate
- **GIVEN** the user duplicated three selected tasks with one action
- **WHEN** the user undoes once
- **THEN** the three copies are removed and the file reads as before

### Requirement: Batch actions

In batch mode the user SHALL be able to select several tasks, top-level tasks and subtasks (see
"Batch actions on subtasks"), and apply one action to all of them: "Complete" (open tasks only; repeating tasks spawn their next occurrence), "Today" and
"Tomorrow" (reschedule; completed and failed tasks: see task-rows "Completion date from the task menu"), in "My day" and "My week" "Shelve" or "Unshelve" (see "Shelving tasks"), "Move to" a list
(tasks already in it are skipped), "Edit details" (see "Editing several tasks at once"), "Duplicate" (see "Duplicating tasks") and "Delete". The actions SHALL apply only to the selected tasks the current
board shows (see "Batch selection per view" in task-rows); while no such task is selected, every action SHALL be
disabled. After the action, batch mode SHALL stay on with the same tasks selected, except deleted ones, so that another action can
follow (see task-rows "Leaving batch mode"), and a notice SHALL report how many tasks were changed. Each batch
action SHALL be one undo step.

#### Scenario: Batch reschedule
- **WHEN** the user selects three tasks and clicks "Tomorrow"
- **THEN** all three get tomorrow's date, a notice reports 3 tasks moved to tomorrow, and batch mode stays on with the three tasks selected

#### Scenario: Nothing selected
- **WHEN** batch mode is on and no task is selected
- **THEN** every action of the bar is disabled
- **WHEN** the user selects a task
- **THEN** the actions are enabled

#### Scenario: Batch complete
- **GIVEN** batch mode with an open task, a completed task and an open repeating task selected
- **WHEN** the user clicks "Complete"
- **THEN** the two open tasks are completed, the repeating task gets its next occurrence and the notice reads "Completed 2 tasks"

#### Scenario: Batch move skips tasks already in the list
- **GIVEN** one selected task in `Home` and two in `Work`
- **WHEN** the user picks `Home` in "Move to"
- **THEN** the two tasks of `Work` are moved and the notice reports 2 tasks

#### Scenario: Batch delete
- **WHEN** the user selects three tasks and clicks "Delete"
- **THEN** the three tasks are removed, the notice reads "Deleted 3 tasks", and batch mode stays on with nothing selected

#### Scenario: Two batch actions in a row
- **GIVEN** batch mode with two tasks of `Home` selected
- **WHEN** the user clicks "Tomorrow" and then picks `Work` in "Move to"
- **THEN** both tasks are in `Work` with tomorrow's date and still selected, and "Move to" shows its label again

#### Scenario: One undo step
- **GIVEN** the user moved three tasks to today with a batch action
- **WHEN** the user undoes once
- **THEN** all three tasks have their previous dates again

#### Scenario: Batch duplicate
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not, in the list `a`, `b`, `c`
- **WHEN** the user clicks "Duplicate"
- **THEN** the list reads `a`, `a`, `b`, `c`, `c`, the notice reads "Duplicated 2 tasks" and batch mode stays on with `a` and `c` selected

### Requirement: Batch bar menu

The batch bar SHALL end with a `⋯` button, labelled "More options", that opens the task menu of the
selection (see task-rows "Task menu of a batch selection"), also when only one task is selected. It
SHALL be disabled while nothing is selected.

#### Scenario: Open the menu from the bar
- **GIVEN** batch mode with the tasks `a` and `c` selected
- **WHEN** the user clicks `⋯` in the batch bar
- **THEN** the menu has the entries a right-click on `a` shows, and "Mark failed" marks `a` and `c` as failed

#### Scenario: One selected task
- **GIVEN** batch mode with only `a` selected
- **WHEN** the user clicks `⋯` in the batch bar and chooses "Postpone one week"
- **THEN** `a` is postponed by a week, and batch mode stays on with `a` selected

### Requirement: Editing several tasks at once

"Edit details" in the batch bar and in the menu of the selection SHALL open the batch details (see
task-detail "Batch details panel"). Applying them SHALL change the chosen fields of every selected
task, subtasks included, as the same edit of that one task in its details would: the postponed count
follows each task's own old date, a quick date button follows the rules of the buttons for open
tasks, a start date gives a task without a date its date, a proposed time is dropped with its day,
the first person of a task sets its "since" date to today and removing the last one clears it.
Blockers and people SHALL only change on open tasks. A chosen list SHALL move the tasks with their
subtasks as "Move to" does, with links of tasks they block kept. All changes of one apply SHALL be one
undo step and one entry of the activity log. Afterwards batch mode SHALL stay on with the same tasks selected and a notice SHALL
report how many tasks were changed; tasks that have all the values already SHALL NOT count, and
without a changed task there SHALL be no undo step.

#### Scenario: One undo step and one log entry
- **GIVEN** three tasks of two lists are selected
- **WHEN** the user picks "Tomorrow", adds the tag `trip` and applies
- **THEN** all three have both, the notice reads "Changed 3 tasks" and the activity log has one new entry for 3 tasks
- **WHEN** the user undoes once
- **THEN** both list files are as before

#### Scenario: Postponed count per task
- **GIVEN** a is due 2026-12-06 and was postponed 2 days, b is due 2026-12-09, and c is due 2026-12-20 and was postponed 4 days
- **WHEN** the user sets the date of all three to 2026-12-10
- **THEN** a is postponed 6 days, b 1 day and c still 4 days

#### Scenario: Clear the dates
- **GIVEN** a with start date, date and deadline, and b with a date are selected
- **WHEN** the user clicks "Clear" and applies
- **THEN** neither has a start date, date or postponed count, and a keeps its deadline

#### Scenario: Start date without a date
- **GIVEN** a without a date and b due 2026-12-09 are selected
- **WHEN** the user sets the start date 2026-12-07
- **THEN** a has the date 2026-12-07 and b keeps its date

#### Scenario: Move to a list with blockers
- **GIVEN** a of `Home` with its subtask s and w of `Work` are selected, and b is blocked by a
- **WHEN** the user picks `Work` as the list and applies
- **THEN** a is in `Work.md` with s as its subtask, w stays in its place and b is still blocked by a

#### Scenario: Nothing to change
- **GIVEN** all selected tasks have tomorrow's date
- **WHEN** the user clicks "Tomorrow" and applies
- **THEN** nothing changes and there is no new undo step

### Requirement: Batch actions on subtasks

Batch actions SHALL apply to selected subtasks as the task menu applies them to a single subtask:
completing, failing, reopening and rescheduling SHALL change the subtask only, and "Move to" a list SHALL
take the subtask out of its parent and add it to the end of that list as a top-level task. A selected subtask
of a task that is selected too SHALL travel with that task when the selection is moved, duplicated or deleted: it SHALL stay
under its parent and SHALL be counted once, as part of the parent. Shelving SHALL apply to the selected top-level
tasks only; when only subtasks are selected, "Shelve" and "Unshelve" SHALL NOT be offered, and "Unshelve" SHALL be
offered when every selected top-level task is shelved.

#### Scenario: Complete a selected subtask
- **GIVEN** batch mode with an open task `p`, its open subtask `s` and the open task `b`, and `s` and `b` selected
- **WHEN** the user clicks "Complete"
- **THEN** `s` and `b` are completed, `p` stays open and the notice reads "Completed 2 tasks"

#### Scenario: Move a subtask to another list
- **GIVEN** the task `p` in `Home` with the subtask `s`, and only `s` selected
- **WHEN** the user picks `Work` in "Move to"
- **THEN** `s` is the last top-level task of `Work`, and `p` stays in `Home` without it

#### Scenario: Selected subtask travels with its parent
- **GIVEN** the task `p` in `Home` with the subtask `s`, and both selected
- **WHEN** the user picks `Work` in "Move to"
- **THEN** `p` is in `Work` with `s` still under it, and the notice reports 1 task moved

#### Scenario: Delete a task with its selected subtask
- **GIVEN** the task `p` with the subtask `s`, the task `b`, and `p`, `s` and `b` selected
- **WHEN** the user clicks "Delete"
- **THEN** `p`, `s` and `b` are removed and the notice reads "Deleted 2 tasks"

#### Scenario: No shelving for subtasks
- **GIVEN** batch mode in "My day" with only a subtask selected
- **THEN** the bar offers neither "Shelve" nor "Unshelve"

### Requirement: Dragging a batch selection

A dragged batch selection (see task-rows, "Dragging a batch selection") SHALL be dropped as a whole, in one undo
step, on the targets that take a single task, with the selected tasks in the order the board shows them; tasks the
board doesn't show (subtasks of a collapsed task) come last. A selected subtask of a selected task SHALL stay
under it. The drop SHALL:

- on a list in the sidebar or a list section or column: move the selected tasks that are not top-level tasks of
  that list to its end; its own top-level tasks stay where they are;
- on a row, gap or end zone of a list board: place the selected tasks together where a single task would go
  (before that row, or at the end), switching to manual order as for one task; when the place is next to a
  selected task, before the first task after it that is not selected;
- on a day card's row or gap: reschedule the selected tasks that are not already on that day, as "Postpone"
  does, and place the open top-level ones, with those already on the day, together in the day's manual order where
  a single task would go; on the card as a whole they go to the end of its order, and when none of them is on that
  day they are only rescheduled, as on a calendar day;
- on a matrix quadrant, a column of "Recurring", a card of "Waiting for" or the "Shelved tasks" card: do with every
  selected task what "Drops that set what a card stands for" describes;
- on a goal card: link every selected task, subtasks included, where it is;
- on a tag or a context in the sidebar: add the tag, or the context's first tag, to every selected task that has no such tag
  itself, where it is, also to a selected subtask of a selected task;
- on "My day" in the sidebar: reschedule every selected task to today;
- on a heading, hour or "All day" strip of the timeline, or an hour or the "All day / no time" area of "Schedule": move
  every selected task there as a single one is moved (see planning-boards "Timeline drops" and "Schedule interactions");
- on a task row that takes subtasks (selections of nothing but subtasks only): move the subtasks together there,
  as for one subtask.

Selected subtasks that end up among top-level tasks SHALL become top-level tasks, with their subtasks and notes.

#### Scenario: Reorder the selection within a list
- **GIVEN** the list `Home` with `a`, `b`, `c` and `d`, and `a` and `c` selected in batch mode
- **WHEN** the user drags `c` onto the row of `d`
- **THEN** `Home` reads `b`, `a`, `c`, `d`, with one undo step to restore it

#### Scenario: Reschedule the selection onto a day
- **GIVEN** batch mode in "My day" with today's tasks `a` and `b` selected, and tomorrow's tasks `x` and `y`
- **WHEN** the user drags `a` onto the row of `y`
- **THEN** `a` and `b` get tomorrow's date, tomorrow's card reads `x`, `a`, `b`, `y`, and a notice reports 2 tasks rescheduled

#### Scenario: Selection onto a quadrant
- **GIVEN** batch mode in the matrix with two unimportant tasks selected
- **WHEN** the user drags one of them onto "Important and urgent"
- **THEN** both become important and urgent, a notice reports 2 tasks moved, and one undo restores both

#### Scenario: Selection onto an hour
- **GIVEN** batch mode is on in "Schedule" with two untimed tasks selected
- **WHEN** the user drags one of them onto the 14:00 slot
- **THEN** both get 14:00, the notice reads "Scheduled 2 tasks for 14:00", and one undo restores both

### Requirement: Undo

The plugin SHALL keep an undo history of up to 30 steps for task changes made in the plugin (add,
edit, complete, fail, reopen, reschedule, move, reorder, reset order, delete and batch actions) and
for deleting a list (see task-lists "Undoing a list deletion"). Each step SHALL restore the affected
list files to their content before the change. If a file cannot be written while undoing, a notice
SHALL say so and the step SHALL stay the next one to undo, so that nothing it holds is lost.

#### Scenario: Batch undo
- **WHEN** the user deletes three tasks of two lists with a batch action and undoes
- **THEN** both list files are restored in one step

#### Scenario: Undo that cannot be written
- **GIVEN** the user deleted the list `Old`, and its file cannot be created
- **WHEN** the user presses Ctrl+Z
- **THEN** the notice reads `Couldn't undo: delete list "Old". Nothing was lost; you can try again.`, and Ctrl+Z brings the list back once its file can be created

#### Scenario: Thirty steps
- **GIVEN** the user made 31 task changes
- **WHEN** the user undoes 31 times
- **THEN** the last 30 changes are undone and the first change is kept

#### Scenario: Undo a move
- **GIVEN** the user moved a task from `Work` to `Home`
- **WHEN** the user undoes
- **THEN** `Work.md` and `Home.md` have their previous content

#### Scenario: Undo a reorder
- **GIVEN** the user dragged c onto a in a list
- **WHEN** the user undoes
- **THEN** the list file lists a, b, c again

### Requirement: Undo access and scope

Undo SHALL be
available with Ctrl/Cmd+Z in the view, the header's "Undo" button (tooltip: "Undo (Ctrl+Z)") and
the mobile "⋯" menu, and SHALL show a notice naming the undone step. List creation, renaming
and reordering, changes to contexts and their order, moving memos, settings, automatic postponing and updating or removing the list figures in all lists (see
list-figures "Figures in all lists") SHALL NOT be undoable.

#### Scenario: Undo a completion
- **WHEN** the user completes a task and presses Ctrl+Z
- **THEN** the task is open again and a notice names the undone action

#### Scenario: Undo button
- **GIVEN** the user completed `a`
- **WHEN** the user clicks "Undo" in the header
- **THEN** `a` is open again and the notice reads "Undone: complete "a""

#### Scenario: Undo from the mobile menu
- **GIVEN** the user completed a task on a phone
- **WHEN** the user chooses "Undo: …" in the `⋯` menu
- **THEN** the task is open again

#### Scenario: List changes are not undoable
- **WHEN** the user renames a list and then presses Ctrl+Z
- **THEN** the list keeps its new name

#### Scenario: Settings are not undoable
- **WHEN** the user changes a setting and then presses Ctrl+Z in the view
- **THEN** the setting keeps its new value

#### Scenario: Updating all lists is not a step
- **GIVEN** the user completed `a` and then ran "Update list figures"
- **WHEN** the user presses Ctrl+Z
- **THEN** `a` is open again and its list file has the content from before the completion

### Requirement: List of recent actions at the Undo button

Resting a mouse or pen on the header's "Undo" button, holding the mouse button on it, right-clicking it, long-pressing it
on a touch device or pressing ↓ while it has the focus SHALL open a list below it with the last actions that can be undone, newest first and at most five, each named
like the "Undone: …" notice names it. Choosing an action SHALL undo it and every action above it in the list, newest first,
because an action can only be undone after the ones made after it; the actions that would be undone SHALL be highlighted
and the list's heading SHALL state their number. One notice SHALL name the undone action, or the number of actions if
there were several. If one of them cannot be undone, the notice of "Undo" SHALL say so and it and the older ones SHALL stay
to be undone. Below the actions, "Undo other actions in Activity" SHALL open the section "Activity"
(see activity-log "Reverting a logged change"); in "Activity" itself it SHALL be left out.

A click on the button SHALL undo the last action as before, and the open list SHALL follow what can still be undone. A hold,
long press or right-click SHALL NOT undo anything by itself. The list SHALL close after a choice, on Escape (which then does nothing else), on a
click or tap elsewhere, when nothing is left to undo and, unless it has the focus, shortly after the pointer left it and the
button. In the list, ↑ and ↓ SHALL move between its entries and Enter SHALL choose one.

#### Scenario: Hover
- **GIVEN** the user completed `a`, `b` and `c`, in this order
- **WHEN** the user rests the mouse on "Undo"
- **THEN** a list shows `Complete "c"`, `Complete "b"`, `Complete "a"` and "Undo other actions in Activity"

#### Scenario: At most five actions
- **GIVEN** the user made seven task changes
- **WHEN** the user rests the mouse on "Undo"
- **THEN** the list shows the last five

#### Scenario: Undo several actions
- **GIVEN** the user completed `a`, `b` and `c`, and the list is open
- **WHEN** the user points at `Complete "b"`
- **THEN** `Complete "c"` and `Complete "b"` are highlighted, and the heading reads "Undo the last 2 actions"
- **WHEN** the user clicks it
- **THEN** `b` and `c` are open again, `a` stays completed, the notice reads "Undid 2 actions" and the list is closed

#### Scenario: Long press
- **GIVEN** the user completed `a` on a tablet
- **WHEN** the user long-presses "Undo"
- **THEN** the list opens, and `a` stays completed

#### Scenario: Tap on a touch device
- **GIVEN** the user completed `a` on a tablet
- **WHEN** the user taps "Undo"
- **THEN** `a` is open again and no list opens

#### Scenario: Pointer leaves
- **GIVEN** the list was opened by hovering
- **WHEN** the pointer moves from the button into the list
- **THEN** the list stays open
- **WHEN** the pointer leaves the list
- **THEN** the list closes

#### Scenario: Keyboard
- **GIVEN** the user completed `a` and `b`, and "Undo" has the focus
- **WHEN** the user presses ↓
- **THEN** the list opens with the focus on `Complete "b"`
- **WHEN** the user presses Escape
- **THEN** the list closes, "Undo" has the focus and nothing else changes

#### Scenario: Open Activity
- **WHEN** the user clicks "Undo other actions in Activity" in the list
- **THEN** the section "Activity" is shown and nothing is undone

#### Scenario: One of the actions cannot be undone
- **GIVEN** the user completed `a` in `Home`, then `b` in `Work`, and `Home.md` cannot be written
- **WHEN** the user chooses `Complete "a"` in the list
- **THEN** `b` is open again, a notice says that `complete "a"` couldn't be undone, and it stays the next one to undo

### Requirement: Locating a task in its file

"Open file" on a task SHALL open its list file and, in source mode, place the cursor on the task's
line and scroll it into view. If the file was changed outside the plugin so that the task's
position no longer matches, the first line with the same title SHALL be used; if none matches, the
file SHALL open without moving the cursor.

#### Scenario: Open a subtask in its file
- **WHEN** the user chooses "Open file" on a subtask
- **THEN** the list file opens with the cursor on the subtask's line

#### Scenario: Task line moved outside the plugin
- **GIVEN** a line was inserted above the task `Pay rent` in the list file outside the plugin
- **WHEN** the user chooses "Open file" on `Pay rent`
- **THEN** the cursor is placed on the first line with the title `Pay rent`

#### Scenario: No matching line
- **GIVEN** the task's line was removed from the file outside the plugin
- **WHEN** the user chooses "Open file" on it
- **THEN** the list file opens without moving the cursor

### Requirement: Moving tasks with the keyboard

While the view has focus and no text field is focused, Alt+↓ SHALL move the selected open task
below the next open top-level task its card shows, and Alt+↑ above the previous one. The result
SHALL be that of dropping the task there with the mouse: in list boards the order in the list file
changes (see "Manual order within lists"), in the day cards of "My day" and "My week" the day's
`[order::n]` numbers (see "Manual order within a day"), and the sort mode switches to "Manual". When
the move switches the sort mode, the notice "Sort mode: Manual" SHALL be shown. The task SHALL stay
selected and be scrolled into view. On boards without a manual order ("Recurring", "My month",
"Schedule", "Waiting for", "Goals" and the board layout of "My day" and "My week") nothing SHALL change and the notice "Tasks can't be reordered on this board" SHALL
be shown; in "Matrix" the keys change the quadrant instead (see matrix-board "Changing priority with
the keyboard"). A completed or failed task SHALL NOT be moved. Keys typed with an input method
editor SHALL be ignored.

#### Scenario: Move down in a list
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c in this order and a is selected
- **WHEN** the user presses Alt+↓
- **THEN** `Home.md` lists b, a, c and a is still selected

#### Scenario: Move up in a list
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c in this order and c is selected
- **WHEN** the user presses Alt+↑ twice
- **THEN** `Home.md` lists c, a, b

#### Scenario: Move within a day
- **GIVEN** the sort mode is "Manual", today's open tasks are shown as a, b, c in "My day" and a is selected
- **WHEN** the user presses Alt+↓
- **THEN** b gets `[order::1]`, a `[order::2]`, c `[order::3]` and the day is shown as b, a, c

#### Scenario: Switches to manual order
- **GIVEN** the sort mode is "Priority first" and today's open tasks are shown as a, b, c in "My day"
- **WHEN** the user selects c and presses Alt+↑
- **THEN** the day is shown as a, c, b, the sort mode is "Manual" and the notice "Sort mode: Manual" is shown

#### Scenario: Board without manual order
- **GIVEN** a task is selected in "Recurring"
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes and the notice "Tasks can't be reordered on this board" is shown

#### Scenario: Notice in the timeline, Waiting for and Goals
- **GIVEN** a task is selected in the board layout of "My day", in "Waiting for" or on a goal card
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes and the notice "Tasks can't be reordered on this board" is shown

#### Scenario: Completed task
- **GIVEN** a completed task is selected in the list `Home`
- **WHEN** the user presses Alt+↑
- **THEN** nothing changes

#### Scenario: With group headers
- **GIVEN** groups are shown, and the list shows a and b in one group and c in the next
- **WHEN** the user selects b and presses Alt+↓
- **THEN** the file lists a, c, b and each task keeps the attribute it is grouped by

### Requirement: Keyboard moves across cards

When the selected task is the last open task of its card and the user presses Alt+↓, the plugin
SHALL move it to the top of the next card the board shows; with Alt+↑ on the first open task, to the
end of the previous card's open tasks. Between day cards this SHALL reschedule the task as a drop on
that day does, with the notice "Rescheduled to …" (see "Postponed counter on rescheduling"); between
list sections, kanban list columns and the list groups of "Unscheduled" it SHALL move the task to
that list (see "Moving tasks between lists"). A collapsed card the task moves into SHALL be
expanded. The move SHALL only happen on a fresh key press: while the key is held down, the task
SHALL stop at the edge of its card. At the first and the last card, in a single list and in the
shelved tasks card nothing SHALL change.

#### Scenario: To the next day
- **GIVEN** today is 2026-12-18, the sort mode is "Manual" and "My day" shows 2026-12-18 with a, b and 2026-12-19 with c
- **WHEN** the user selects b and presses Alt+↓
- **THEN** b is dated 2026-12-19 and shown above c, and a notice "Rescheduled to …" names the new date

#### Scenario: To the previous day
- **GIVEN** today is 2026-12-18, the sort mode is "Manual" and "My day" shows 2026-12-18 with a and 2026-12-19 with c, d
- **WHEN** the user selects c and presses Alt+↑
- **THEN** c is dated 2026-12-18 and shown below a

#### Scenario: To the next list
- **GIVEN** the sort mode is "Manual" and "All" shows the list `Home` with a, b followed by the list `Work` with c
- **WHEN** the user selects b and presses Alt+↓
- **THEN** b is removed from `Home.md` and `Work.md` lists b, c

#### Scenario: Held key stops at the edge
- **GIVEN** the sort mode is "Manual" and "My day" shows today with a, b and tomorrow with c
- **WHEN** the user selects a and holds Alt+↓ down
- **THEN** a moves below b and stays on today
- **WHEN** the user releases the key and presses Alt+↓ again
- **THEN** a is moved to tomorrow

#### Scenario: Into a collapsed card
- **GIVEN** "My day" shows 3 days and the second card is collapsed
- **WHEN** the user presses Alt+↓ on the last open task of the first card
- **THEN** the task is on the second day and the second card is expanded

#### Scenario: Last card
- **GIVEN** the selected task is the last open task of the last card
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

### Requirement: Keyboard moves of subtasks

With a subtask selected, Alt+↑ and Alt+↓ SHALL move it one place among the open subtasks of its
parent, on every board and in every sort mode, keeping its own subtasks, note and attributes (see
"Manual order of subtasks"). It SHALL stop at the first and the last place and SHALL NOT leave its
parent.

#### Scenario: Move a subtask down
- **GIVEN** the task p with the subtasks a, b, c, expanded, and a selected
- **WHEN** the user presses Alt+↓
- **THEN** p's subtasks are written and shown as b, a, c

#### Scenario: Subtask at the edge
- **GIVEN** the task p with the subtasks a, b and b selected
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

#### Scenario: In the matrix
- **GIVEN** "Matrix" shows the task p with the subtasks a, b, expanded, and b selected
- **WHEN** the user presses Alt+↑
- **THEN** p's subtasks are written as b, a and no notice is shown

### Requirement: Keyboard moves of a batch selection

In batch mode Alt+↑ and Alt+↓ SHALL move the selected open tasks of one card as a block: they are
placed together, in the order shown, above the row before the topmost selected task (Alt+↑) or below
the row after the bottommost one (Alt+↓). Batch mode SHALL stay on and the selection SHALL be kept.
The block SHALL stop at the edge of its card. When the selection spans several cards, nothing SHALL
change and the notice "Select tasks of one card to move them" SHALL be shown. The move SHALL be one
undo step.

#### Scenario: Move a block
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c, d and batch mode is on with b and c selected
- **WHEN** the user presses Alt+↓
- **THEN** `Home.md` lists a, d, b, c, batch mode is on and b and c are selected

#### Scenario: Selection with a gap
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c, d and batch mode is on with b and d selected
- **WHEN** the user presses Alt+↑
- **THEN** `Home.md` lists b, d, a, c

#### Scenario: Selection over two cards
- **GIVEN** batch mode is on with a task of today and a task of tomorrow selected in "My day"
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes and the notice "Select tasks of one card to move them" is shown

#### Scenario: Block at the edge
- **GIVEN** batch mode is on with the two last open tasks of a day card selected
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

### Requirement: Indenting tasks with the keyboard

While the view has focus, Alt+→ SHALL make the selected open top-level task the last subtask of the
open top-level task shown above it in the same card, with the result of a drop on the right half of
that row (see "Making a task a subtask by drag and drop"), whether or not the setting for the right
half is on. The task above SHALL be expanded and the moved task SHALL stay selected. In batch mode the
selected open top-level tasks of one card SHALL become the last subtasks of the task above the
topmost of them, in the order shown, with batch mode and the selection kept; the keys SHALL also work
while the checkbox of a row has the focus. Without a task above, nothing SHALL happen. As with a drop,
only top-level tasks take subtasks: with only subtasks selected nothing SHALL change and a notice
SHALL say so. When the selection spans several cards, or the board shows no rows, a notice SHALL say
so. Each key press SHALL be one undo step; a held key SHALL NOT repeat it. In a text field the keys
SHALL do what they do there, except in the title field of a row (see "Moving a task while its title is edited")
and in the "Add task" and "Add subtask" fields (see inline-add-row "Moving the field with the keyboard"); Tab SHALL
keep moving the focus unless the user turned it into an indent key (see "Tab as an indent key").

#### Scenario: Indent a task
- **GIVEN** the list `Home` contains a with the subtask s, then b and c, and b is selected
- **WHEN** the user presses Alt+→
- **THEN** b is the last subtask of a, a is expanded and b is still selected
- **WHEN** the user undoes once
- **THEN** b is a top-level task after a again

#### Scenario: Into the task above of another list
- **GIVEN** today's card in "My day" shows a of `Home` and below it w of `Work`, which is selected
- **WHEN** the user presses Alt+→
- **THEN** w is a subtask of a in `Home.md` and no longer in `Work.md`

#### Scenario: Nothing above
- **GIVEN** the first task of a card is selected
- **WHEN** the user presses Alt+→
- **THEN** nothing changes and no notice is shown

#### Scenario: Subtasks go no deeper
- **GIVEN** the second subtask of a task is selected
- **WHEN** the user presses Alt+→
- **THEN** nothing changes and the notice "A subtask can't be moved below another subtask" is shown

#### Scenario: Indent a batch selection
- **GIVEN** the list `Home` contains a, b, c, d and batch mode is on with b and d selected
- **WHEN** the user presses Alt+→
- **THEN** b and d are the last subtasks of a, batch mode is on and both are selected
- **WHEN** the user undoes once
- **THEN** `Home.md` lists a, b, c, d again

#### Scenario: Ticked with the checkbox
- **GIVEN** the user ticked b with its checkbox, which has the focus
- **WHEN** the user presses Alt+→
- **THEN** b is a subtask of the task above it

#### Scenario: Selection over two cards
- **GIVEN** batch mode is on with a task of `Home` and a task of `Work` selected in "All"
- **WHEN** the user presses Alt+→
- **THEN** nothing changes and the notice "Select tasks of one card to move them" is shown

#### Scenario: Tab keeps moving the focus
- **GIVEN** a task is selected
- **WHEN** the user presses Tab, or presses Alt+→ in the search box
- **THEN** no task is moved

### Requirement: Tab as an indent key

On devices where the setting "Tab and Shift+Tab indent tasks" is on (off by default, see settings "Working with tasks"), Tab SHALL
act as Alt+→ and Shift+Tab as Alt+← wherever these keys act in the Quiet Tasks view and the Today panel: on the selected task or
batch selection of a board that shows it as a row, on a task whose title is edited in its row, and in the "Add task" and "Add
subtask" fields (see inline-add-row "Moving the field with the keyboard"). While the detail drawer is open, Tab SHALL
move the focus into it and through it, also from the selected row (see task-detail "Tab stays in the details"): a selected task is
indented only while its details are closed (see task-rows "Opening details by double-click"). In every other text field, in
dialogs, on the "What now?" screen and without a selected task, Tab SHALL move the focus. Where the setting is off, Tab SHALL move the focus everywhere.

#### Scenario: Selected task
- **GIVEN** the setting is on, the list `Home` contains a, b, c and b is selected with its details closed
- **WHEN** the user presses Tab
- **THEN** b is a subtask of a
- **WHEN** the user presses Shift+Tab
- **THEN** b is a top-level task after a again

#### Scenario: While typing
- **GIVEN** the setting is on and `Pack` is typed in the "Add task" field below the last task `c`
- **WHEN** the user presses Tab
- **THEN** `Pack` is in the "Add subtask" field of `c`
- **WHEN** the user presses Shift+Tab
- **THEN** `Pack` is in the "Add task" field again

#### Scenario: Off by default
- **GIVEN** a new installation with a task selected
- **WHEN** the user presses Tab, on the board or in an "Add task" field
- **THEN** the focus moves on and no task and no field is moved

#### Scenario: On some devices
- **GIVEN** the setting is "Desktop only", and b below a is selected with its details closed
- **WHEN** the user presses Tab in the desktop app
- **THEN** b is a subtask of a
- **WHEN** the user presses Shift+Tab on a keyboard connected to a phone
- **THEN** the focus moves on and b stays a subtask of a

#### Scenario: Where Tab keeps moving the focus
- **GIVEN** the setting is on
- **WHEN** the user clicks a row, which opens its details, and presses Tab
- **THEN** the focus moves into the detail drawer and no task is moved
- **WHEN** the user presses Tab on a button of the detail drawer, in the search box or without a selected task
- **THEN** the focus moves on and no task is moved

### Requirement: Moving a task while its title is edited

While the title of a task is edited in its row in the Quiet Tasks view (see task-rows "Row actions"), Alt+↑, Alt+↓,
Alt+→ and Alt+← SHALL move that task as they move a selected task, whichever task is selected, and in batch mode only
that task. The title SHALL stay in edit mode where the task is shown then, with the typed text, the preview chips
switched off, the text selection and the focus; the move itself SHALL NOT save the title. When the board doesn't show
the task after the move, the typed title SHALL be saved. In the Today panel, whose tasks are not moved with the
keyboard, the keys SHALL do what they do in a text field.

#### Scenario: Move and go on typing
- **GIVEN** the list `Home` contains a, b, c and the title of a is changed to `alpha` in its row, not saved yet
- **WHEN** the user presses Alt+↓
- **THEN** `Home.md` lists b, a, c, and the title field of a shows `alpha` with the focus and the same text selected
- **WHEN** the user presses Alt+↑ and Enter
- **THEN** `Home.md` lists alpha, b, c

#### Scenario: Indent and unindent while editing
- **GIVEN** the list `Home` contains a, b, c, c is selected and the title of b is edited
- **WHEN** the user presses Alt+→
- **THEN** b is a subtask of a and its title is still edited
- **WHEN** the user presses Alt+← and Escape
- **THEN** b is a top-level task after a again, with its old title

#### Scenario: To another card
- **GIVEN** the title of the only task of today's card in "My day" is edited
- **WHEN** the user presses Alt+↓
- **THEN** the task has tomorrow's date and its title is still edited, in tomorrow's card

### Requirement: Unindenting subtasks with the keyboard

Alt+← SHALL make the selected open subtask a top-level task right after the task it belongs to; a
subtask of a subtask SHALL move one level up, right after its parent. On a day card the task SHALL
also get the card's day and a place in its order, as a drop there gives it, with a notice when its
date changes. Outside a move one level up, the sort mode SHALL switch to "Manual" as with a drop. In
batch mode the selected open subtasks of one task SHALL move together, with batch mode and the
selection kept; subtasks of several tasks SHALL stay, with the notice "Select subtasks of one task to
make them top-level tasks". Top-level tasks SHALL NOT change. Each key press SHALL be one undo step;
a held key SHALL NOT repeat it.

#### Scenario: Unindent a subtask
- **GIVEN** the list `Home` contains a with the subtasks s and t, then b, and s is selected
- **WHEN** the user presses Alt+←
- **THEN** `Home.md` lists a with the subtask t, then s, then b, and s is still selected
- **WHEN** the user undoes once
- **THEN** s is the first subtask of a again

#### Scenario: Back after indenting
- **GIVEN** the user made b a subtask of a with Alt+→
- **WHEN** the user presses Alt+←
- **THEN** b is a top-level task right after a again

#### Scenario: On a day card
- **GIVEN** today's card shows a with the undated subtask s, then b, and s is selected
- **WHEN** the user presses Alt+←
- **THEN** s has today's date and is shown between a and b, and a notice names the day

#### Scenario: Nested subtask
- **GIVEN** a has the subtasks s and t, and s has the subtask deep, which is selected
- **WHEN** the user presses Alt+←
- **THEN** deep is a subtask of a, between s and t

#### Scenario: Unindent a batch selection
- **GIVEN** batch mode is on with the subtasks s and u of a selected
- **WHEN** the user presses Alt+←
- **THEN** s and u are top-level tasks right after a and both are still selected
- **WHEN** subtasks of two tasks are selected and the user presses Alt+←
- **THEN** nothing changes and the notice "Select subtasks of one task to make them top-level tasks" is shown

#### Scenario: Top-level task
- **GIVEN** a top-level task is selected
- **WHEN** the user presses Alt+←
- **THEN** nothing changes

### Requirement: Undo of keyboard moves

Keyboard moves of the same task, or of the same batch selection, that follow each other without
another task change in between SHALL be one undo step, moves to another card or quadrant included. Undoing it
SHALL restore the list files as they were before the first of these moves. The sort mode SHALL NOT be
restored (see "Undo access and scope").

#### Scenario: Several presses, one step
- **GIVEN** the sort mode is "Manual" and the list `Home` contains a, b, c, d
- **WHEN** the user selects a, presses Alt+↓ three times and undoes once
- **THEN** `Home.md` lists a, b, c, d again

#### Scenario: Another change starts a new step
- **GIVEN** the sort mode is "Manual" and the list `Home` contains a, b, c, d
- **WHEN** the user moves a down once, completes d, moves a down again and undoes once
- **THEN** `Home.md` lists b, a, c, d with d completed

#### Scenario: Across a card
- **GIVEN** the user moved a task down within today and then to tomorrow with Alt+↓
- **WHEN** the user undoes once
- **THEN** the task has its previous date and place again

#### Scenario: Sort mode stays
- **GIVEN** the sort mode was "Priority first" and a keyboard move switched it to "Manual"
- **WHEN** the user undoes the move
- **THEN** the sort mode is still "Manual"

### Requirement: Next occurrence keeps goals

The copy that "Next occurrence of repeating tasks" inserts SHALL keep the goal links of the task and
of its subtasks.

#### Scenario: Copy keeps the goal
- **GIVEN** today is 2026-12-19
- **WHEN** the user completes `- [ ] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]]`
- **THEN** the list contains `- [x] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]] ✅ 2026-12-19` followed by `- [ ] Long run 📅 2026-12-26 🔁 every week [goal::[[Half marathon]]]`

#### Scenario: Copy keeps a subtask's goal
- **GIVEN** today is 2026-12-19
- **WHEN** the user completes `- [ ] Weekly review 📅 2026-12-19 🔁 every week` with the subtask `  - [ ] Update roadmap [goal::[[Ship v2]]]`
- **THEN** the copy dated 2026-12-26 has the open subtask `  - [ ] Update roadmap [goal::[[Ship v2]]]`

### Requirement: Undo of goal changes

Changing a goal's period, state, target or unit in the plugin ("Reached", "Dropped", "Extend",
"Reactivate", "Save" in "Edit goal") SHALL be one undo step that restores the goal note as it was.
Creating, renaming and deleting a goal SHALL NOT be undo steps.

#### Scenario: Undo "Reached"
- **GIVEN** the active goal `Ship v2` whose note has the frontmatter `period: 2027-Q1`
- **WHEN** the user clicks "Reached" and then undoes
- **THEN** the note's frontmatter is `period: 2027-Q1` again and the goal is active

#### Scenario: Undo "Extend"
- **GIVEN** today is 2027-04-03 and `Ship v2` has `period: 2027-Q1`
- **WHEN** the user clicks "Extend" and then undoes
- **THEN** the note has `period: 2027-Q1` again

### Requirement: Batch goal action

In batch mode the batch bar SHALL offer "Goal", which lets the user pick an active goal and links
every selected task to it; tasks that already name the goal SHALL be skipped. Afterwards batch mode
SHALL end and a notice SHALL report how many tasks were changed. The action SHALL be one undo step.

#### Scenario: Link three tasks
- **GIVEN** the tasks `- [ ] a`, `- [ ] b [goal::[[Ship v2]]]` and `- [ ] c #x 📅 2026-12-20` are selected
- **WHEN** the user clicks "Goal" and picks `Ship v2`
- **THEN** the lines are `- [ ] a [goal::[[Ship v2]]]`, `- [ ] b [goal::[[Ship v2]]]` and `- [ ] c #x 📅 2026-12-20 [goal::[[Ship v2]]]`, and a notice reports 2 changed tasks

#### Scenario: Undo
- **WHEN** the user undoes after the batch action
- **THEN** `a` and `c` name no goal again, in one step

#### Scenario: Tasks from several lists
- **GIVEN** a task of the list `Work` and a task of the list `Home` are selected in "My day"
- **WHEN** the user clicks "Goal" and picks `Ship v2`
- **THEN** both list files are changed and one undo restores both

### Requirement: List defaults apply to new top-level tasks only

The plugin SHALL apply a list's defaults for new tasks only when a top-level task is created in
that list. It SHALL NOT change the date or tags of a task because of the defaults when the task is
moved into the list, when a subtask is added, when the next occurrence of a repeating task is
created, when tasks are imported, when a task line is written in the list file outside the plugin,
or when the list's defaults change.

#### Scenario: Moved task keeps its values
- **GIVEN** the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the user moves the task `- [ ] Call Anna #family` from `Home` to `Errands`
- **THEN** `Errands.md` has the line `- [ ] Call Anna #family` without a date and without `#out`

#### Scenario: Subtask gets no defaults
- **GIVEN** the list `Errands` has `default-date: today` and `default-tags: [out]` and the task `Shopping`
- **WHEN** the user adds the subtask `Milk` to `Shopping` in the detail drawer
- **THEN** `  - [ ] Milk` is written without a date and without a tag

#### Scenario: Line written in the file
- **GIVEN** the list `Errands` has `default-tags: [out]`
- **WHEN** the user types the line `- [ ] Post office` into `Errands.md` in the editor
- **THEN** the task `Post office` is shown without the tag `#out` and the file is not changed by the plugin

#### Scenario: Next occurrence keeps the copied values
- **GIVEN** the list `Errands` has `default-tags: [out]` and the task `- [ ] Water plants 📅 2026-12-18 🔁 every week` without tags
- **WHEN** the user completes the task
- **THEN** the next occurrence is created without the tag `#out`

#### Scenario: Changing the defaults keeps existing tasks
- **GIVEN** the list `Errands` contains `- [ ] Buy stamps`
- **WHEN** the user applies the default tag `#out` to `Errands`
- **THEN** the line `- [ ] Buy stamps` is unchanged

### Requirement: Time fields when tasks are copied or moved

The next occurrence of a repeating task SHALL keep the estimate of the completed task and SHALL have
no spent time; the completed task SHALL keep both. Its subtasks SHALL be treated the same way. Moving
a task to another list SHALL keep its estimate and spent time.

#### Scenario: Next occurrence
- **GIVEN** today is 2026-12-19 and `Work.md` contains `- [ ] Review 📅 2026-12-19 🔁 every week [estimate::1h] [spent::50m]`
- **WHEN** the user completes the task
- **THEN** the completed line still has `[estimate::1h] [spent::50m]`, and the next occurrence, dated 2026-12-26, has `[estimate::1h]` and no spent time

#### Scenario: Move to another list
- **GIVEN** `- [ ] a [estimate::1h] [spent::20m]` in `Inbox`
- **WHEN** the user moves it to `Work`
- **THEN** `Work.md` contains `- [ ] a [estimate::1h] [spent::20m]`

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
counts overdue tasks (the quick filters "Overdue" and "Postponed", the matrix's "Overdue" and "Postponed" filters, the count of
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

### Requirement: Undo notice on touch devices

On touch devices, after the user completes, fails, reopens, reschedules, moves to another list,
shelves, unshelves or deletes one or more tasks from a task row (its circle, a swipe or the task
menu) or from the batch bar, the plugin SHALL show a notice for 6 seconds that names the action
and has an "Undo" button. Tapping "Undo" SHALL undo that step as Ctrl/Cmd+Z does (see "Undo access
and scope") and close the notice. A notice SHALL be shown only for actions that made an undo step,
and a newer notice SHALL replace an older one. On devices with a fine pointer no such notice SHALL
be shown.

#### Scenario: Undo a swiped completion
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user completes `a` by swiping
- **THEN** a notice names the completion of `a` and has an "Undo" button
- **WHEN** the user taps "Undo"
- **THEN** `a` is open again and the notice closes

#### Scenario: Undo a deletion from the menu
- **GIVEN** a touch device and the task `a`
- **WHEN** the user long-presses `a`, chooses "Delete" and taps "Undo" in the notice
- **THEN** `a` is back in its list

#### Scenario: Notice after a batch action
- **GIVEN** a touch device and three tasks selected in batch mode
- **WHEN** the user taps "Tomorrow" in the batch bar and then "Undo" in the notice
- **THEN** all three tasks have their earlier dates again

#### Scenario: Notice goes away
- **GIVEN** a touch device
- **WHEN** the user completes `a` and waits 6 seconds
- **THEN** the notice is gone, and "Undo: …" in the header's `⋯` menu still undoes the completion

#### Scenario: Newer notice replaces the older
- **GIVEN** a touch device
- **WHEN** the user completes `a` and right after it `b`
- **THEN** one notice is shown, for `b`, and its "Undo" reopens `b` only

#### Scenario: No change, no notice
- **GIVEN** a touch device, today is 2026-12-05 and the task `a` is dated 2026-12-05
- **WHEN** the user chooses "Move to today" in the menu of `a`
- **THEN** no notice with "Undo" is shown

#### Scenario: Desktop shows no undo notice
- **GIVEN** a device with a fine pointer
- **WHEN** the user completes `a` with its circle
- **THEN** no notice with an "Undo" button is shown
