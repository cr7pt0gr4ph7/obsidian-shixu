## ADDED Requirements

### Requirement: Shown day of each board

"My day", "My week", "Schedule" and "My month" SHALL each keep the day, week or month they were moved
to until the view is closed; moving one of them SHALL NOT move another.

#### Scenario: Moving My week leaves My day
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks › in "My week" and then opens "My day"
- **THEN** the first card of "My day" is 2026-12-18
- **WHEN** the user clicks › twice in "My day" and opens "My week" again
- **THEN** "My week" still shows Monday 2026-12-21 to Sunday 2026-12-27

### Requirement: Shelved tasks in the schedule

Unlike the day cards, "Schedule" SHALL list the shelved tasks of the shown day among the others, those with a time in
their hour. Their events and rows SHALL have the shelf icon with the tooltip "Shelved". Rows of shelved tasks on other boards SHALL NOT have the icon.

#### Scenario: Shelved task in its hour
- **GIVEN** today has the tasks `- [ ] a ⏰ 09:30 [shelved::yes]`, `- [ ] b ⏰ 10:00` and `- [ ] c [shelved::yes]`
- **WHEN** the user opens "Schedule"
- **THEN** `a` is in the 09:00 row and `c` under "All day / no time", both with the shelf icon, and `b` has none

#### Scenario: Taken off the shelf
- **WHEN** the user chooses "Move out of shelf" for `a` on another board and returns to "Schedule"
- **THEN** `a` is in the same row without the shelf icon

## MODIFIED Requirements

### Requirement: Day cards

In "My day" the cards after the first, and in "My week" every card, SHALL be collapsible: a click on the
header SHALL hide or show the card's tasks. Each board SHALL keep its collapsed cards for the session. Each card SHALL be a drop target: tasks from
other days are rescheduled to it. A task dropped on the card's header SHALL be moved to the end of the day
if it is on that day already; in the card's body it SHALL be placed where the line shows (see task-rows
"Drop indicators").

#### Scenario: Drop on a later day
- **WHEN** the user drops a task of today on the card of tomorrow
- **THEN** the task is rescheduled to tomorrow

#### Scenario: Collapse a later card
- **GIVEN** "My day" shows 3 days
- **WHEN** the user clicks the header of the second card
- **THEN** its tasks are hidden, and clicking again shows them

#### Scenario: First card is not collapsible
- **WHEN** the user clicks the header of the first card
- **THEN** its tasks stay visible

#### Scenario: Collapse a card of My week
- **GIVEN** "My week" shows tasks on Wednesday and Thursday
- **WHEN** the user clicks the header of Wednesday's card
- **THEN** its tasks are hidden, its number of open tasks stays, and Thursday's tasks and the card of the same day in "My day" are unchanged
- **WHEN** the user clicks the header again
- **THEN** its tasks are shown

#### Scenario: Drop on the same day
- **GIVEN** the tasks `A` and `B` on today, in this order
- **WHEN** the user drops `A` on the header of today's card
- **THEN** `A` is moved after `B`

#### Scenario: Reschedule notice
- **WHEN** the user drops a task of today on the card of tomorrow
- **THEN** a notice "Rescheduled to …" names the new date

### Requirement: Day progress bar

The first card of "My day" SHALL show a progress bar with `done/total (pct%)` of that day's tasks,
with a tooltip. `done` SHALL be the day's completed tasks. `total` SHALL be the completed tasks and the open tasks that can be
finished that day: without failed tasks, without blocked and waiting tasks (see task-dependencies "Actionable tasks") and without
open multi-day tasks whose date is after that day. The bar SHALL be hidden while `total` is 0 and the day has no failed task. Clicking the bar (or
Enter / Space on it) SHALL show or hide the list of the day's completed and failed tasks, one slim line each with a
check mark or cross, the title (links as their text) and the list; clicking one of them, or Enter / Space on it, SHALL open it in the detail drawer.

#### Scenario: Expand the done list
- **GIVEN** today has 4 tasks of which 1 is completed
- **THEN** the bar reads `1/4 (25%)`
- **WHEN** the user clicks the bar
- **THEN** the completed task is listed below it

#### Scenario: Failed tasks are left out of the total
- **GIVEN** today has 4 tasks, of which 1 is completed and 1 is failed
- **THEN** the bar reads `1/3 (33%)`
- **WHEN** the user expands the bar
- **THEN** the completed and the failed task are listed below it

#### Scenario: Blocked and waiting tasks are left out of the total
- **GIVEN** today has a completed task and three open tasks, of which one is blocked and one is waiting
- **THEN** the bar reads `1/2 (50%)` and the heading of the card shows 3

#### Scenario: Only blocked and waiting tasks
- **GIVEN** the only task of today is waiting
- **THEN** the card shows no progress bar, and its heading shows 1

#### Scenario: Multi-day task that continues
- **GIVEN** today is 2026-12-21, with the completed task `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and the open task `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** the bar reads `1/1 (100%)` and `b` is still shown as a row of the card

#### Scenario: Multi-day task on its last day
- **GIVEN** today is 2026-12-22, with the completed task `- [x] a 📅 2026-12-22 ✅ 2026-12-22` and the open task `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** the bar reads `1/2 (50%)`

#### Scenario: Tooltip
- **GIVEN** the interface is English and today has 4 tasks of which 1 is completed
- **THEN** the bar's tooltip ends with "1 out of 4 tasks completed (25%)"

#### Scenario: Keyboard toggle
- **GIVEN** the progress bar has focus
- **WHEN** the user presses Enter or Space
- **THEN** the list of completed and failed tasks is shown, and pressing it again hides it

#### Scenario: Open a done task
- **GIVEN** the list of the day's completed tasks is shown
- **WHEN** the user clicks one of them
- **THEN** it opens in the detail drawer

#### Scenario: Only on the first card
- **GIVEN** "My day" shows 3 days, each with tasks
- **THEN** only the first card shows a progress bar

### Requirement: Current time in the schedule

On today, the current hour SHALL be highlighted with a line at the current minute, and the view SHALL scroll to
it when opened. The line SHALL be in front of the tasks and half transparent, so that a title below it stays readable.

#### Scenario: Current hour
- **GIVEN** it is 14:30 and "Schedule" shows today
- **WHEN** the user opens "Schedule"
- **THEN** the 14:00 row is highlighted with a line halfway down and scrolled into view

#### Scenario: Line across a task
- **GIVEN** it is 14:10 and a task is at `⏰ 14:00`
- **THEN** in "Schedule" and in the timeline the line is in front of the task, with half its opacity

#### Scenario: Other day
- **GIVEN** "Schedule" shows tomorrow
- **THEN** no hour is highlighted and no current-time line is shown

### Requirement: Planned time of a day

The header of a day card in "My day" and "My week" SHALL show the planned time of the day: the sum of
the estimates of the open top-level tasks the card shows, each as shown on its row (see task-rows "Time on
rows"), as `<time> planned`. Tasks hidden by the search, a filter or the chosen context SHALL NOT count, and
neither SHALL shelved tasks. A card whose open tasks have no estimate SHALL show nothing.

#### Scenario: Planned time follows the filters
- **GIVEN** today has `- [ ] a #x 📅 2026-12-19 [estimate::2h]` and `- [ ] b 📅 2026-12-19 [estimate::1h]`
- **WHEN** the user filters by `#x` in "My day" or "My week"
- **THEN** today's card header shows `2h planned`
- **WHEN** the user removes the filter and searches for `b`
- **THEN** it shows `1h planned`

#### Scenario: Sum of the estimates
- **GIVEN** today is 2026-12-19 with the open tasks `- [ ] a 📅 2026-12-19 [estimate::2h]`, `- [ ] b 📅 2026-12-19 [estimate::1h30m]` and `- [ ] c 📅 2026-12-19`
- **WHEN** "My day" is shown
- **THEN** today's card header shows `3h30m planned`

#### Scenario: No estimates
- **GIVEN** none of today's open tasks has an estimate
- **THEN** today's card header shows no planned time

#### Scenario: Completed tasks do not count
- **GIVEN** today has `- [x] a 📅 2026-12-19 [estimate::2h] ✅ 2026-12-19` and `- [ ] b 📅 2026-12-19 [estimate::1h]`
- **THEN** today's card header shows `1h planned`

#### Scenario: Estimates of subtasks
- **GIVEN** today has `- [ ] p 📅 2026-12-19` with the subtasks `- [ ] c [estimate::30m]` and `- [ ] d [estimate::45m]`
- **THEN** today's card header shows `1h15m planned`

### Requirement: Current time in the timeline

When today is one of the shown days, the plugin SHALL show a line at the current minute in the
current hour of today's column, and opening the board (clicking it in the sidebar, switching to the
board layout, or as the view's default section) SHALL scroll today's column and the current hour
into view. The line SHALL look as in "Schedule": in front of the tasks and half transparent. Other columns SHALL show no line.

#### Scenario: Line in today's column
- **GIVEN** it is 14:30 on Saturday 2026-12-19 and "My week" is opened in the board layout
- **THEN** Saturday's column shows a line halfway down its 14:00 row, the row is scrolled into view, and no other column shows a line

#### Scenario: Today not shown
- **GIVEN** "My week" shows next week in the board layout
- **THEN** no column is marked as today and no line is shown

#### Scenario: Today's column scrolled into view
- **GIVEN** today is Sunday and the seven columns do not fit the pane
- **WHEN** the user opens "My week" in the board layout
- **THEN** Sunday's column is scrolled into view
