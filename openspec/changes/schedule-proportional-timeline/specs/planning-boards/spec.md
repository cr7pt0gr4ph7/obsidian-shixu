## ADDED Requirements

### Requirement: Schedule layouts

"Schedule" SHALL be shown in the blocks layout (see "Blocks in the schedule") or the hours layout (the hour rows of
"Schedule timeline"). A header button SHALL switch between them: "Hours" in the blocks layout, "Blocks" in the hours
layout. The choice SHALL be saved; the blocks layout SHALL be the default, also for existing installations. Both
layouts SHALL show the same day, the same "All day / no time" area and the same date navigation.

#### Scenario: Blocks by default
- **GIVEN** a new installation, or an existing one that never switched the layout of "Schedule"
- **WHEN** the user opens "Schedule"
- **THEN** the blocks layout is shown and the header button reads "Hours"

#### Scenario: Switch to the hours
- **WHEN** the user clicks "Hours" in "Schedule"
- **THEN** the hour rows are shown, the button reads "Blocks", and "Schedule" opens with the hour rows after a restart

### Requirement: Blocks in the schedule

In the blocks layout each timed task of the shown day SHALL be a block in one column of the day, starting at its time
and as tall as its length, with one hour as tall as in the hours layout. Its length SHALL be its estimate as shown on its
row (see task-rows "Time on rows"); a task without one SHALL get the "Default task length in minutes" (see settings "Day
planning settings") and a faded lower edge. A block SHALL show a completion circle, its range (`09:00–10:30`) and its
title in its list's color, and be at least one text line tall; a title that does not fit SHALL be cut off, with the full
title and range as tooltip. Completed and failed tasks SHALL be shown as blocks as well, as their rows are. Hour lines
with their labels SHALL run behind the blocks.

#### Scenario: Block of an estimated task
- **GIVEN** the task `Review 📅 2026-12-22 ⏰ 14:00 [estimate::1h30m]` in the red list `Work`
- **WHEN** "Schedule" shows 2026-12-22 in the blocks layout
- **THEN** a red block from the 14:00 line to halfway between 15:00 and 16:00 shows a circle, `14:00–15:30` and `Review`

#### Scenario: Task without an estimate
- **GIVEN** the default task length is 30 and the task `Call ⏰ 09:00` today
- **THEN** its block reaches from 09:00 to 09:30, shows `09:00–09:30` and has a faded lower edge

#### Scenario: Estimate from the subtasks
- **GIVEN** the task `p ⏰ 10:00` today with the subtasks `c [estimate::30m]` and `d [estimate::45m]`
- **THEN** the block of `p` reaches from 10:00 to 11:15

#### Scenario: Short block
- **GIVEN** the task `Pills ⏰ 08:00 [estimate::5m]` today
- **THEN** its block is one text line tall and its tooltip reads `08:00–08:05 Pills`

### Requirement: Overlapping blocks

Blocks whose times overlap SHALL be shown side by side, sharing the width of the day in equal columns, the earliest start
leftmost; a block SHALL use the columns to its right that no overlapping block needs. At most 4 columns SHALL be shown,
and at most 2 on a board under 500 pixels wide. The blocks that do not fit SHALL be collapsed into a "+N" chip at the start
of the first block they overlap, which opens a list of them; choosing one opens it in the detail drawer. Calendar events
(see calendar-events "Events in Schedule") SHALL take part in the columns.

#### Scenario: Two overlapping tasks
- **GIVEN** today's tasks `a ⏰ 09:00 [estimate::1h]` and `b ⏰ 09:30 [estimate::1h]`
- **THEN** `a` fills the left half of the day from 09:00 to 10:00 and `b` the right half from 09:30 to 10:30

#### Scenario: No overlap, full width
- **GIVEN** today's tasks `a ⏰ 09:00 [estimate::30m]` and `b ⏰ 09:30 [estimate::30m]`
- **THEN** both blocks use the whole width

#### Scenario: Three at once on a phone
- **GIVEN** the board is 400 pixels wide and three tasks today from 09:00 to 10:00
- **THEN** two blocks are shown side by side and a chip "+1" lists the third

### Requirement: Shown hours of the schedule

Both layouts SHALL show the hours of the setting "Timeline hours" (see settings "Timeline settings"). In the hours layout
tasks before the first hour SHALL be shown in its row and tasks after the last hour in the last row, with their real
times. In the blocks layout the timeline SHALL start and end at these hours; the number of the shown day's timed tasks that
end before the first hour SHALL be shown as "↑ N earlier" at the top, and of those that start at or after the end as "↓ N
later" at the bottom. Clicking a marker SHALL list these tasks; choosing one opens it in the detail drawer. A block that
starts before the first hour or ends after the last SHALL be cut off at the edge and show its full range. A block SHALL
end at midnight of the shown day at the latest.

#### Scenario: Early and late tasks in the blocks layout
- **GIVEN** "Timeline hours" is `07:00-23:00` and today's tasks `a ⏰ 06:00 [estimate::30m]` and `b ⏰ 23:15`
- **THEN** the top of the timeline shows "↑ 1 earlier" and the bottom "↓ 1 later"
- **WHEN** the user clicks "↑ 1 earlier"
- **THEN** a list shows `06:00–06:30 a`

#### Scenario: Block across the first hour
- **GIVEN** "Timeline hours" is `07:00-23:00` and today's task `a ⏰ 06:30 [estimate::1h]`
- **THEN** its block reaches from 07:00 to 07:30 and shows `06:30–07:30`

#### Scenario: Other hours
- **GIVEN** "Timeline hours" is `06:00-24:00`
- **THEN** both layouts of "Schedule" start at 06:00 and end at midnight

### Requirement: Planned time in the schedule

The date bar of "Schedule" SHALL show the planned time of the shown day as "Planned time of a day" computes it for a day
card, and, when blocks of open tasks overlap, the number of open tasks whose block overlaps another's:
`3h30m planned · 2 overlapping`. Calendar events SHALL NOT count. With no estimate among the open tasks and no overlap,
nothing SHALL be shown. Both layouts SHALL show it.

#### Scenario: Planned time and overlaps
- **GIVEN** today's open tasks `a ⏰ 09:00 [estimate::1h]`, `b ⏰ 09:30 [estimate::1h]` and `c [estimate::1h30m]`
- **THEN** the date bar shows `3h30m planned · 2 overlapping`

#### Scenario: Nothing planned
- **GIVEN** today's open tasks have no estimate and no two blocks overlap
- **THEN** the date bar shows no planned time

### Requirement: Moving and resizing blocks

In the blocks layout, with a mouse or pen, dragging a block SHALL move its task to the time under the upper edge of the
block, and dragging its lower edge SHALL change its length. Tasks dragged from "All day / no time" or the "+N" and marker
lists SHALL be placed at the time under the pointer. Times and lengths SHALL snap to the setting "Timeline step" (see
settings "Timeline settings"), to 5 minutes while Alt is held; a length SHALL be at least one step. While dragging, the
block SHALL show its new range. On release the task's date SHALL become the shown day and its time the new start, or its
own estimate the new length, as one undo step with the notice "Scheduled for <time>" or "<range> (<length>)". A resized
parent SHALL get its own estimate, which then wins over its subtasks' sum. Moving SHALL keep the length and SHALL remove
a proposed time's marker (see task-file-format "Proposed time marker"); resizing SHALL keep it. A moved task SHALL be
handled otherwise as a drop in "Schedule interactions": a shelved task is taken off the shelf, a subtask becomes a
top-level task and a multi-day task keeps its length. Pressing Escape while dragging SHALL cancel the drag.

#### Scenario: Move by a quarter hour
- **GIVEN** the step is 15 minutes and today's task `a ⏰ 09:00 [estimate::1h]`
- **WHEN** the user drags its block down by 20 minutes
- **THEN** the task reads `⏰ 09:15 [estimate::1h]` and the notice reads "Scheduled for 09:15"

#### Scenario: Resize sets the estimate
- **GIVEN** the step is 15 minutes and today's task `a ⏰ 09:00` without an estimate
- **WHEN** the user drags the lower edge of its block to 10:10
- **THEN** the task gets `[estimate::1h15m]`

#### Scenario: Fine steps with Alt
- **GIVEN** the step is 15 minutes
- **WHEN** the user drags a block starting at 09:00 down by 7 minutes while holding Alt
- **THEN** the task's time becomes 09:05

#### Scenario: Drop an untimed task at a time
- **GIVEN** the step is 15 minutes and the untimed task `Taxes` today
- **WHEN** the user drops it at 14:40 on the blocks layout
- **THEN** the task gets `⏰ 14:30` and no estimate

#### Scenario: Resize a parent
- **GIVEN** the task `p ⏰ 10:00` with the subtasks `c [estimate::30m]` and `d [estimate::45m]`
- **WHEN** the user drags the lower edge of the block of `p` to 12:00
- **THEN** `p` gets `[estimate::2h]` and its block reaches to 12:00

#### Scenario: Moving fixes a proposed time
- **GIVEN** today's task `a ⏰ 10:10 [proposed::yes]`
- **WHEN** the user moves its block to 11:00
- **THEN** the line reads `⏰ 11:00` without `[proposed::yes]`

#### Scenario: One undo step
- **WHEN** the user resizes a block and presses Ctrl+Z
- **THEN** the task has its previous estimate

### Requirement: Blocks on touch devices

On touch devices the first tap on a block of the blocks layout SHALL select it and show a move handle and a resize handle
at its lower edge; a tap on a selected block SHALL open it in the detail drawer, and a tap elsewhere SHALL end the
selection. Dragging a handle SHALL move or resize the block as in "Moving and resizing blocks", with pointer events. A
drag that starts anywhere else, also on an unselected block, SHALL scroll the board. Long-press SHALL open the task menu.

#### Scenario: Select, then move
- **GIVEN** a touch device and today's block `a ⏰ 09:00 [estimate::30m]`
- **WHEN** the user taps the block
- **THEN** it is selected and shows its handles, and the drawer stays closed
- **WHEN** the user drags the move handle down by one hour
- **THEN** the task reads `⏰ 10:00`

#### Scenario: Second tap opens the drawer
- **GIVEN** a touch device and a selected block
- **WHEN** the user taps it again
- **THEN** its task opens in the detail drawer

#### Scenario: Scrolling over blocks
- **GIVEN** a touch device and no block selected
- **WHEN** the user swipes up over a block
- **THEN** the board scrolls and no task changes

### Requirement: Clicks in the blocks layout

In the blocks layout clicking the empty part of the day SHALL open "New task" with the shown day and the time under the
pointer rounded down to "Timeline step", with the other defaults of "Schedule interactions". Clicking a block, or
pressing Enter while it has the focus, SHALL open it in the detail drawer, and its circle SHALL complete or reopen it.
`↑` and `↓` SHALL step through the tasks as in the hours layout.

#### Scenario: Click at 15:40
- **GIVEN** the step is 15 minutes and "Schedule" shows 2026-12-19 in the blocks layout
- **WHEN** the user clicks the empty part of the day at 15:40
- **THEN** "New task" opens with the date 2026-12-19 and the time 15:30

### Requirement: Timetable preview in the blocks layout

In the blocks layout each proposed block of "Fit my day" (see "Timetable preview") SHALL be shown at its proposed start
with its length, with a dashed outline, and take part in the overlap columns. With a mouse the user SHALL be able to drag
it to a time; it SHALL then be placed at the earliest free start at or after that time, snapped to "Timeline step", as
"Adjusting the timetable preview" places a block moved to an hour. Its menu and `✕` SHALL work as in the hours layout.

#### Scenario: Preview at the real length
- **GIVEN** the proposal of the scenario "Length from the estimate"
- **THEN** the blocks layout shows the dashed block of `a` from 09:00 to 10:30

#### Scenario: Drag a proposed block to a time
- **GIVEN** the step is 15 minutes and a preview with `a` 09:00–09:30 and a free afternoon
- **WHEN** the user drags the block of `a` to 14:20
- **THEN** the preview shows `a` at 14:15–14:45

## MODIFIED Requirements

### Requirement: Schedule timeline

"Schedule" SHALL show one day (today, shifted by ‹ and ›, reset by "Today") with an "All day / no
time" area for the day's tasks without a time and a timeline of the hours of "Shown hours of the schedule", 07:00 to
23:00 by default. In the hours layout (see "Schedule layouts") the timeline SHALL have one row per hour, and timed tasks
SHALL be placed in their hour, with earlier and later times as "Shown hours of the schedule" says, sorted by time,
earliest first. Each event SHALL show a completion circle, its time, or its range when it has an estimate, and title, in
its list's color. The number next to "All day / no time" SHALL count the open tasks listed there (see also "Days off").

#### Scenario: Untimed task
- **WHEN** a task today has no time
- **THEN** it is listed under "All day / no time"

#### Scenario: Open tasks counted
- **GIVEN** "Hide completed" is off, with an open and a completed task without a time today
- **THEN** both are listed under "All day / no time" and the number next to it is 1

#### Scenario: Early task
- **GIVEN** the hours layout and the default "Timeline hours"
- **WHEN** a task today has `⏰ 06:30`
- **THEN** it is shown in the 07:00 row with the time 06:30

#### Scenario: Hours of the timeline
- **WHEN** "Schedule" is shown in the hours layout with the default "Timeline hours"
- **THEN** the timeline has one row per hour from 07:00 to 23:00

#### Scenario: Late task
- **GIVEN** the hours layout and the default "Timeline hours"
- **WHEN** a task today has `⏰ 23:45`
- **THEN** it is shown in the 23:00 row with the time 23:45

#### Scenario: Sorted by time
- **GIVEN** the hours layout and two tasks today at `⏰ 09:40` and `⏰ 09:10`
- **THEN** both are shown in the 09:00 row, 09:10 first

#### Scenario: Event appearance
- **GIVEN** the hours layout and a task `Standup ⏰ 09:30` today in the red list `Work`
- **THEN** its event shows a completion circle, `09:30` and `Standup`, in red

#### Scenario: Range in the hours layout
- **GIVEN** the hours layout and a task `Review ⏰ 14:00 [estimate::1h30m]` today
- **THEN** its event in the 14:00 row shows `14:00–15:30` and `Review`

#### Scenario: Navigate days
- **WHEN** the user clicks › in "Schedule"
- **THEN** tomorrow's tasks are shown
- **WHEN** the user clicks "Today"
- **THEN** today's tasks are shown again

### Requirement: Current time in the schedule

On today, a line SHALL be shown at the current minute, and the view SHALL scroll to it when opened; in the hours layout
the current hour SHALL also be highlighted. The line SHALL be in front of the tasks and half transparent, so that a title
below it stays readable. When the current time is outside the shown hours, no line SHALL be shown and the view SHALL
open at the first hour.

#### Scenario: Current hour
- **GIVEN** it is 14:30, "Schedule" shows today in the hours layout
- **WHEN** the user opens "Schedule"
- **THEN** the 14:00 row is highlighted with a line halfway down and scrolled into view

#### Scenario: Line in the blocks layout
- **GIVEN** it is 14:30, "Schedule" shows today in the blocks layout
- **WHEN** the user opens "Schedule"
- **THEN** a line is shown halfway between the 14:00 and 15:00 lines and scrolled into view

#### Scenario: Line across a task
- **GIVEN** it is 14:10 and a task is at `⏰ 14:00`
- **THEN** in "Schedule" and in the timeline the line is in front of the task, with half its opacity

#### Scenario: Other day
- **GIVEN** "Schedule" shows tomorrow
- **THEN** no hour is highlighted and no current-time line is shown

### Requirement: Schedule interactions

In the hours layout clicking an empty hour slot SHALL open "New task" with that day and hour, and otherwise the same
defaults as `N` (the tag, list and goals filtered for). Dropping a task on an hour
slot SHALL set its date to the shown day and its time to the full hour, with a notice, as in the timeline: a task
whose time is already in that hour SHALL keep its minutes, a multi-day task SHALL keep its length, a shelved task SHALL
be taken off the shelf and a subtask SHALL become a top-level task. The blocks layout SHALL follow "Clicks in the blocks
layout" and "Moving and resizing blocks" instead. In both layouts the "All day / no time" area SHALL take dropped
tasks too: it sets the shown day and removes the time, with the notice "Rescheduled to …", and keeps the estimate. Clicking an
event, or pressing Enter while it has the focus, SHALL open it in the detail drawer and its circle
SHALL complete or reopen it. The event of the task open in the drawer SHALL be marked as selected, and
`↑` and `↓` SHALL step through the tasks without a time and then the events, from top to bottom.

#### Scenario: Drag to schedule
- **GIVEN** the hours layout
- **WHEN** the user drops an untimed task on the 14:00 slot
- **THEN** the task gets the shown date and `⏰ 14:00`

#### Scenario: Click an empty slot
- **GIVEN** "Schedule" shows 2026-12-19 in the hours layout
- **WHEN** the user clicks the empty part of the 15:00 slot
- **THEN** "New task" opens with the date 2026-12-19 and the time 15:00

#### Scenario: Empty slot while filtering
- **GIVEN** the tag filter `#work` is active in "Schedule"
- **WHEN** the user clicks the empty part of the 15:00 slot
- **THEN** "New task" opens with the tag `work` chosen

#### Scenario: Selected event
- **GIVEN** "Schedule" shows the untimed task `Read` and the events `Standup ⏰ 09:00` and `Lunch ⏰ 12:00`, and `Read` is selected
- **WHEN** the user presses `↓` twice
- **THEN** `Lunch` is open in the detail drawer and its event is marked as selected

#### Scenario: Drop notice and full hour
- **GIVEN** the hours layout
- **WHEN** the user drops a task with `⏰ 09:20` on the 16:00 slot
- **THEN** the task's time becomes 16:00 and the notice "Scheduled for 16:00" is shown

#### Scenario: Click an event
- **WHEN** the user clicks an event
- **THEN** the task opens in the detail drawer

#### Scenario: Complete from the timeline
- **WHEN** the user clicks the circle of an open event
- **THEN** the task is completed, and clicking the circle again reopens it

#### Scenario: Drop on All day
- **GIVEN** "Schedule" shows today with the event `a ⏰ 09:20 [estimate::30m]`
- **WHEN** the user drops it on "All day / no time"
- **THEN** the area is highlighted, then `a` is listed there and has today's date without a time and still `[estimate::30m]`

#### Scenario: Same hour keeps the minutes
- **GIVEN** the hours layout and the event `a ⏰ 09:20` of the shown day
- **WHEN** the user drops it on the 09:00 slot
- **THEN** nothing changes

#### Scenario: Multi-day and shelved tasks
- **GIVEN** the hours layout and the shown day 2026-12-05 with the tasks `a 🛫 2026-12-04 📅 2026-12-06` and `b 📅 2026-12-05 [shelved::yes]`
- **WHEN** the user drops `a` on the 10:00 slot and `b` on the 11:00 slot
- **THEN** `a` keeps both dates and gets `⏰ 10:00`, and `b` gets `⏰ 11:00` and is no longer shelved

#### Scenario: Subtask on an hour
- **GIVEN** the hours layout
- **WHEN** the user drops the subtask `s` of `p` on the 14:00 slot
- **THEN** `s` is a top-level task right after `p` with the shown date and `⏰ 14:00`
