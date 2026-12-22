## ADDED Requirements

### Requirement: Fit my day button

The head of "All day / no time" in "Schedule" SHALL show a button "Fit my day" that proposes times
for the shown day (see "Timetable placement rule") and opens the preview (see "Timetable preview").
While the shown day has an open task with a proposed time (see task-file-format "Proposed time
marker"), the button SHALL read "Re-fit from now" on today and "Re-fit" on another day. The button
SHALL be disabled, with a tooltip saying why, on a day before today, while the day has no task to
place, and while a preview is open.

#### Scenario: Button on the board
- **GIVEN** today is 2026-12-21 and "Schedule" shows today with the open task `- [ ] a 📅 2026-12-21`
- **THEN** the head of "All day / no time" shows the button "Fit my day"

#### Scenario: Re-fit on today
- **GIVEN** today is 2026-12-21 and the open task `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** "Schedule" shows today
- **THEN** the button reads "Re-fit from now"

#### Scenario: Re-fit on another day
- **GIVEN** today is 2026-12-21 and the open task `- [ ] a 📅 2026-12-22 ⏰ 10:10 [proposed::yes]`
- **WHEN** "Schedule" shows 2026-12-22
- **THEN** the button reads "Re-fit"

#### Scenario: Nothing to place
- **GIVEN** every open task of the shown day has a time without the proposed marker
- **THEN** the button is disabled and its tooltip reads "No tasks without a time"

#### Scenario: Past day
- **GIVEN** today is 2026-12-21
- **WHEN** "Schedule" shows 2026-12-20
- **THEN** the button is disabled

### Requirement: Timetable placement rule

The plugin SHALL propose times by this rule, using the settings "Working hours", "Default task
length" and "Break between tasks" (see settings "Day planning settings"):

- Tasks to place: the open top-level tasks listed for the shown day that have no time or a
  proposed time, except shelved tasks, blocked and waiting tasks (see the capabilities
  `task-dependencies` and `waiting-for`) and multi-day tasks whose date is after the shown day. They
  SHALL be taken in the order "All day / no time" lists tasks in the current sort mode.
- Fixed tasks: every open top-level task of the shown day with a time that is not proposed,
  whether or not a filter hides it. Each SHALL count as busy from its time for the default task
  length. Completed and failed tasks, and the proposed time of a blocked or waiting task, SHALL NOT
  count as busy.
- Each task to place SHALL get the earliest start, on a multiple of 5 minutes, at which its whole
  length lies within one working period, overlaps no fixed task and no block placed before it, and
  starts at least the break after the end of any fixed task or placed block that ends before it. A
  block MAY end exactly when a fixed task starts. Tasks SHALL NOT be split.
- On today no block SHALL start before the current time, rounded up to a multiple of 5 minutes.
- A task with no such start SHALL be reported as not fitting (see "Tasks that did not fit"), and
  the tasks after it SHALL still be tried.

#### Scenario: A day around a fixed task
- **GIVEN** today is 2026-12-21, it is 08:40, the working hours are `09:00-12:30, 14:00-18:00`, the task length is 30 and the break 10 minutes, and the sort mode is "Priority first"
- **AND** today's open tasks are `Standup ⏰ 09:30` and, without a time, `Report` (important and urgent), `Review` (important), `Call` (urgent), `Email` and `Tidy`
- **WHEN** the user clicks "Fit my day"
- **THEN** the proposal is `Report` 09:00–09:30, `Review` 10:10–10:40, `Call` 10:50–11:20, `Email` 11:30–12:00 and `Tidy` 14:00–14:30

#### Scenario: Manual order decides
- **GIVEN** the sort mode is "Manual" and today's open untimed tasks are `a` with `[order::2]` and `b` with `[order::1]`, and the whole working day is free
- **WHEN** the user clicks "Fit my day" before the working hours start
- **THEN** `b` is proposed before `a`

#### Scenario: Not before now
- **GIVEN** today is 2026-12-21, it is 10:02, the working hours are `09:00-12:30, 14:00-18:00` and today has one open untimed task
- **WHEN** the user clicks "Fit my day"
- **THEN** the task is proposed for 10:05–10:35

#### Scenario: Another day starts with the working hours
- **GIVEN** today is 2026-12-21, it is 16:00 and the working hours are `09:00-12:30, 14:00-18:00`
- **WHEN** the user clicks "Fit my day" on 2026-12-22, which has one open untimed task
- **THEN** the task is proposed for 09:00–09:30

#### Scenario: Whole tasks only
- **GIVEN** the working hours are `09:00-12:30, 14:00-18:00`, the break is 10 minutes and a block ends at 12:00
- **WHEN** the next 30-minute task is placed
- **THEN** it is proposed for 14:00–14:30, because 12:10–12:40 would leave the working period

#### Scenario: Break after a fixed task
- **GIVEN** a fixed task at `⏰ 09:30`, a task length of 30 and a break of 10 minutes
- **THEN** no block is proposed to start between 09:01 and 10:09

#### Scenario: Completed timed task is not busy
- **GIVEN** today's task `- [x] Standup 📅 2026-12-21 ⏰ 09:30 ✅ 2026-12-21`
- **THEN** a block can be proposed for 09:30

#### Scenario: Day is full
- **GIVEN** today is 2026-12-21, it is 17:20, the working hours end at 18:00, the task length is 30 and the break 10 minutes, and today has the open untimed tasks `a` and `b`
- **WHEN** the user clicks "Fit my day"
- **THEN** `a` is proposed for 17:20–17:50 and `b` is listed under "Did not fit"

#### Scenario: Tasks left out
- **GIVEN** today is 2026-12-21 and the open tasks `- [ ] s 📅 2026-12-21 [shelved::yes]` and `- [ ] m 🛫 2026-12-20 📅 2026-12-23`
- **WHEN** the user clicks "Fit my day"
- **THEN** neither `s` nor `m` gets a proposed time or is listed under "Did not fit"

#### Scenario: Blocked and waiting tasks left out
- **GIVEN** today is 2026-12-21 and the list `Work` holds the open tasks `- [ ] a 📅 2026-12-21 ^a1`, `- [ ] b 📅 2026-12-21 [blockedBy::[[Work#^a1]]]` and `- [ ] c 📅 2026-12-21 [waiting::[[Alice]]] [since::2026-12-20]`
- **WHEN** the user clicks "Fit my day"
- **THEN** only `a` gets a proposed time, and neither `b` nor `c` is listed under "Did not fit"

#### Scenario: Last day of a multi-day task
- **GIVEN** today is 2026-12-23 and the open task `- [ ] m 🛫 2026-12-20 📅 2026-12-23`
- **WHEN** the user clicks "Fit my day"
- **THEN** `m` gets a proposed time

#### Scenario: Hidden fixed task stays busy
- **GIVEN** a search hides today's open task `Standup ⏰ 09:30`
- **WHEN** the user clicks "Fit my day"
- **THEN** no block is proposed to overlap 09:30–10:00

#### Scenario: Re-fit keeps chosen times
- **GIVEN** today is 2026-12-21, it is 14:00, and today's open tasks are `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`, `- [ ] b 📅 2026-12-21 ⏰ 15:00` and `- [ ] c 📅 2026-12-21`
- **WHEN** the user clicks "Re-fit from now"
- **THEN** `a` and `c` get new proposed times at or after 14:00 that do not overlap 15:00–15:30, and `b` stays at 15:00

### Requirement: Timetable preview

A proposal SHALL be shown as a preview and SHALL NOT change any file until the user applies it.
Each proposed task SHALL be shown as a block with a dashed outline in the timeline row of its start
hour (clamped to 07:00–23:00 like timed tasks), with its time range and title in its list's color,
sorted by time together with the events of that row. While the preview is open, an event whose
proposed time is being planned again SHALL be shown only as its block. A bar above the timeline SHALL state how many
tasks have a proposed time and how many did not fit, and offer "Apply" and "Discard". "Apply" SHALL
save the proposal (see task-operations "Applying a proposed timetable") and close the preview;
"Discard" SHALL close it without a change. The preview SHALL also be closed without a change when
another day or section is shown. When the task lists change while the preview is open, the proposal
SHALL be computed again, keeping the blocks the user moved or removed as far as their tasks are
still to be placed.

#### Scenario: Preview after the button
- **GIVEN** the proposal of the scenario "A day around a fixed task"
- **THEN** the 09:00 row shows a dashed block `09:00–09:30 Report` before the event `09:30 Standup`, and the bar reads "Proposal: 5 tasks" with "Apply" and "Discard"

#### Scenario: Nothing is written before Apply
- **WHEN** the user clicks "Fit my day"
- **THEN** no list file changes and the header shows no new undo step

#### Scenario: Discard
- **WHEN** the user clicks "Discard"
- **THEN** the dashed blocks and the bar disappear and no list file has changed

#### Scenario: Bar with tasks that did not fit
- **GIVEN** a proposal with 4 placed tasks and 1 task that did not fit
- **THEN** the bar reads "Proposal: 4 tasks, 1 did not fit"

#### Scenario: Leaving the day
- **GIVEN** a preview is open on today
- **WHEN** the user clicks › and then "Today"
- **THEN** no preview is shown and no list file has changed

#### Scenario: File changed during the preview
- **GIVEN** a preview proposes `a` for 09:00–09:30 and `b` for 09:40–10:10
- **WHEN** `a` is completed in the Markdown editor
- **THEN** the preview proposes `b` for 09:00–09:30 and no longer shows `a`

#### Scenario: Re-fit shows each task once
- **GIVEN** today is 2026-12-21, it is 14:00 and the task `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user clicks "Re-fit from now"
- **THEN** the 10:00 row no longer shows `a` and the 14:00 row shows the dashed block `14:00–14:30 a`

#### Scenario: Early block
- **GIVEN** the working hours are `06:00-12:00` and a task is proposed for 06:00–06:30
- **THEN** its block is shown in the 07:00 row with the range `06:00–06:30`

### Requirement: Adjusting the timetable preview

In the preview each block SHALL have a `✕` button that removes its task from the proposal, and a
menu button whose menu offers "Earlier" (the hour before the block's start hour), "Later" (the
hour after it), "Morning" (before 12:00), "Afternoon" (from 12:00) and "Not today" (the same as
`✕`). Tapping a block on a touch device SHALL open this menu. With a mouse the user SHALL also be
able to drag a block to an hour row. A block moved to an hour SHALL be placed at the earliest free
start at or after that hour, also outside the working hours; a block sent to the morning or the
afternoon SHALL be placed at the earliest free start within the working periods that start in that
half of the day (before 12:00 or from 12:00), each taken as a whole. Moved blocks SHALL keep their place while the other blocks are placed again around them by the
placement rule. A moved block for which no start is free SHALL be listed under "Did not fit". A
removed task SHALL stay in "All day / no time" and SHALL NOT be listed under "Did not fit".

#### Scenario: Drag a block to an hour
- **GIVEN** a preview with `a` 09:00–09:30, `b` 09:40–10:10 and `c` 10:20–10:50, a 10-minute break and working hours from 09:00
- **WHEN** the user drags the block of `c` to the 09:00 row
- **THEN** the preview shows `c` 09:00–09:30, `a` 09:40–10:10 and `b` 10:20–10:50

#### Scenario: Outside the working hours
- **GIVEN** the working hours end at 18:00
- **WHEN** the user drags a block to the 19:00 row, which is free
- **THEN** the block is shown at 19:00–19:30

#### Scenario: Remove a block
- **GIVEN** a preview with `a` 09:00–09:30 and `b` 09:40–10:10
- **WHEN** the user clicks `✕` on the block of `a`
- **THEN** the preview shows only `b`, at 09:00–09:30, and `a` stays in "All day / no time"

#### Scenario: Afternoon
- **GIVEN** the working hours are `09:00-12:30, 14:00-18:00` and a preview with `a` 09:00–09:30
- **WHEN** the user chooses "Afternoon" in the menu of the block
- **THEN** the block is shown at 14:00–14:30

#### Scenario: Later
- **GIVEN** a preview with `a` 09:00–09:30 and a free day
- **WHEN** the user chooses "Later" in the menu of the block
- **THEN** the block is shown at 10:00–10:30

#### Scenario: Tap on a touch device
- **GIVEN** a touch device and an open preview
- **WHEN** the user taps a block
- **THEN** a menu offers "Earlier", "Later", "Morning", "Afternoon" and "Not today"

#### Scenario: No dragging on touch
- **GIVEN** a touch device and an open preview
- **WHEN** the user presses and moves a block
- **THEN** the block is not moved

#### Scenario: Moved block without room
- **GIVEN** the working hours are `09:00-12:00` and a preview with `a` 09:00–09:30
- **WHEN** the user chooses "Afternoon" in the menu of the block
- **THEN** `a` is listed under "Did not fit"

### Requirement: Tasks that did not fit

While a preview has tasks that did not fit, it SHALL list them under "Did not fit" below the bar,
with a button "Move to tomorrow". The button SHALL reschedule these tasks to the day after the
shown day, like the batch action "Tomorrow" does for a date (see task-operations "Postponed counter
on rescheduling"), as one undo step of its own, and the preview SHALL stay open for the other
tasks.

#### Scenario: List of tasks that did not fit
- **GIVEN** the proposal of the scenario "Day is full"
- **THEN** "Did not fit" lists `b` and offers "Move to tomorrow"

#### Scenario: Move to tomorrow
- **GIVEN** "Schedule" shows 2026-12-21 and "Did not fit" lists `- [ ] b 📅 2026-12-21`
- **WHEN** the user clicks "Move to tomorrow"
- **THEN** the line becomes `- [ ] b 📅 2026-12-22 [postponed::1]`, the preview still shows the other blocks and "Did not fit" is gone

#### Scenario: Undo the move only
- **GIVEN** the user clicked "Move to tomorrow" and then "Apply"
- **WHEN** the user undoes twice
- **THEN** the first undo removes the applied times and the second moves `b` back to 2026-12-21

#### Scenario: Everything fits
- **GIVEN** a proposal in which every task has a time
- **THEN** no "Did not fit" list is shown

### Requirement: Events with a proposed time

Outside a preview, an event whose time is proposed SHALL be shown like other events, with a dashed
outline and the tooltip "Proposed time", so that the user can tell which times "Re-fit" will change.

#### Scenario: Proposed event
- **GIVEN** today's task `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **THEN** its event in the 10:00 row has a dashed outline and the tooltip "Proposed time"

#### Scenario: Chosen time
- **GIVEN** today's task `- [ ] b 📅 2026-12-21 ⏰ 15:00`
- **THEN** its event has no dashed outline
