## MODIFIED Requirements

### Requirement: Month reports and drops

Days in the calendar and day cards in the stream SHALL accept dropped tasks, which are rescheduled to
that day, also on the left half of a row's line in a card; a task that has the date already SHALL stay unchanged. A
subtask SHALL become a top-level task (see task-operations "Drops that set what a card stands for"), and a completed
task SHALL get that day as its completion date (see task-operations "Dropping a completed task on a day"). The header's "Report" button SHALL copy the shown month's report (see
statistics-and-reports).

#### Scenario: Drop on a calendar day
- **WHEN** the user drops a task on December 20 in the calendar
- **THEN** the task's date becomes 2026-12-20 and a notice confirms it

#### Scenario: Drop on a stream card
- **WHEN** the user drops a task on the card of December 21 in the stream
- **THEN** the task's date becomes 2026-12-21

#### Scenario: Monthly report
- **GIVEN** "My month" shows November 2026
- **WHEN** the user clicks "Report"
- **THEN** the report of November 2026 is copied to the clipboard

#### Scenario: Subtask on a day
- **GIVEN** the task `p 📅 2026-12-10` with the subtask `s`, and `q 📅 2026-12-11`
- **WHEN** the user drops `s` on the left half of the line of `q`
- **THEN** `s` is a top-level task right after `p`, due 2026-12-11, and the sort mode is unchanged

### Requirement: Schedule interactions

Clicking an empty hour slot SHALL open "New task" with that day and hour, and otherwise the same
defaults as `N` (the tag, list and goals filtered for). Dropping a task on an hour
slot SHALL set its date to the shown day and its time to the full hour, with a notice, as in the timeline: a task
whose time is already in that hour SHALL keep its minutes, a multi-day task SHALL keep its length, a shelved task SHALL
be taken off the shelf and a subtask SHALL become a top-level task. The "All day / no time" area SHALL take dropped
tasks too: it sets the shown day and removes the time, with the notice "Rescheduled to …". Clicking an
event, or pressing Enter while it has the focus, SHALL open it in the detail drawer and its circle
SHALL complete or reopen it. The event of the task open in the drawer SHALL be marked as selected, and
`↑` and `↓` SHALL step through the tasks without a time and then the events, from top to bottom.

#### Scenario: Drag to schedule
- **WHEN** the user drops an untimed task on the 14:00 slot
- **THEN** the task gets the shown date and `⏰ 14:00`

#### Scenario: Click an empty slot
- **GIVEN** "Schedule" shows 2026-12-19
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
- **WHEN** the user drops a task with `⏰ 09:20` on the 16:00 slot
- **THEN** the task's time becomes 16:00 and the notice "Scheduled for 16:00" is shown

#### Scenario: Click an event
- **WHEN** the user clicks an event
- **THEN** the task opens in the detail drawer

#### Scenario: Complete from the timeline
- **WHEN** the user clicks the circle of an open event
- **THEN** the task is completed, and clicking the circle again reopens it

#### Scenario: Drop on All day
- **GIVEN** "Schedule" shows today with the event `a ⏰ 09:20`
- **WHEN** the user drops it on "All day / no time"
- **THEN** the area is highlighted, then `a` is listed there and has today's date without a time

#### Scenario: Same hour keeps the minutes
- **GIVEN** the event `a ⏰ 09:20` of the shown day
- **WHEN** the user drops it on the 09:00 slot
- **THEN** nothing changes

#### Scenario: Multi-day and shelved tasks
- **GIVEN** the shown day 2026-12-05 with the tasks `a 🛫 2026-12-04 📅 2026-12-06` and `b 📅 2026-12-05 [shelved::yes]`
- **WHEN** the user drops `a` on the 10:00 slot and `b` on the 11:00 slot
- **THEN** `a` keeps both dates and gets `⏰ 10:00`, and `b` gets `⏰ 11:00` and is no longer shelved

#### Scenario: Subtask on an hour
- **WHEN** the user drops the subtask `s` of `p` on the 14:00 slot
- **THEN** `s` is a top-level task right after `p` with the shown date and `⏰ 14:00`

### Requirement: Timeline drops

In the board layout chips, bars and events SHALL be draggable, and every hour of every day and every
day's part of the "All day" strip SHALL be a drop target, also where a multi-day bar lies over it: the
day under the pointer takes the task, not the bar. Dropping a task on an hour SHALL set its
date to that day and its time to the full hour; a task whose time is already in that hour SHALL keep
its minutes. Dropping a task on a day's "All day" strip SHALL set its date to that day and remove
its time. Dropping a task on a day's heading SHALL set its date to that day and keep its time. A dropped subtask SHALL
become a top-level task, and a completed task SHALL be handled as in task-operations "Dropping a completed task on a
day". The postponed count SHALL change as for a drop on a day card (task-operations
"Postponed counter" and "Postponed counter on rescheduling"). Each drop SHALL be one undo step and show a notice naming the new day and, on an
hour, the time. In the sort mode "Manual" the "All day" strip SHALL NOT be reordered by dropping.

#### Scenario: Move to another day and hour
- **GIVEN** the task `Dentist 📅 2026-12-15 ⏰ 10:20`
- **WHEN** the user drops it on the 14:00 row of the column of 2026-12-17
- **THEN** the task reads `📅 2026-12-17 ⏰ 14:00` and a notice names 2026-12-17 and 14:00

#### Scenario: Same hour on another day keeps the minutes
- **GIVEN** the task `Dentist 📅 2026-12-15 ⏰ 10:20`
- **WHEN** the user drops it on the 10:00 row of the column of 2026-12-17
- **THEN** the task reads `📅 2026-12-17 ⏰ 10:20`

#### Scenario: Give an untimed task a time
- **WHEN** the user drops the chip of `Taxes 📅 2026-12-18` on the 16:00 row of the column of 2026-12-18
- **THEN** the task gets `⏰ 16:00` and keeps its date

#### Scenario: Drop on the all-day strip removes the time
- **GIVEN** the task `Dentist 📅 2026-12-15 ⏰ 10:20`
- **WHEN** the user drops it on the "All day" strip of the column of 2026-12-16
- **THEN** the task reads `📅 2026-12-16` without a time, and a notice "Rescheduled to …" names the new date

#### Scenario: Later day counts as postponed
- **GIVEN** the task `a 📅 2026-12-15`
- **WHEN** the user drops it on the "All day" strip of the column of 2026-12-17
- **THEN** the task has `[postponed::2]`

#### Scenario: One undo step
- **WHEN** the user drops a task on another day and presses Ctrl+Z
- **THEN** the task has its previous date, start date, time and postponed count

#### Scenario: No reordering in the strip
- **GIVEN** the sort mode "Manual" and today's untimed tasks `A` and `B`, in this order
- **WHEN** the user drops `A` on today's "All day" strip
- **THEN** the order is still `A`, `B` and no file is changed

#### Scenario: Drop on a day's heading
- **GIVEN** the task `a 📅 2026-12-03 ⏰ 10:20`
- **WHEN** the user drops it on the heading of 2026-12-04
- **THEN** the heading is highlighted, then the task reads `📅 2026-12-04 ⏰ 10:20` and a notice names the day and the time

### Requirement: Day cards

In "My day" the cards after the first, and in "My week" every card, SHALL be collapsible: a click on the
header SHALL hide or show the card's tasks. Each board SHALL keep its collapsed cards for the session. Each card SHALL be a drop target: tasks from
other days are rescheduled to it, and a subtask becomes a top-level task of the day (see task-operations "Manual order
within a day"; for a completed task "Dropping a completed task on a day"). A task dropped on the card's header SHALL be moved to the end of the day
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

#### Scenario: Subtask on a day card
- **GIVEN** today's task `p` with the subtask `s` in "My day"
- **WHEN** the user drops `s` on the header of tomorrow's card
- **THEN** `s` is a top-level task right after `p`, due tomorrow

### Requirement: Shelf in the board layout

In the board layout the "Shelved tasks" card SHALL be shown below the timeline, as described in
"Shelved tasks card", and shelved tasks SHALL NOT be shown in the columns. Dropping a shelved task on
an hour or on a day's "All day" strip SHALL take it off the shelf in addition to "Timeline drops".

#### Scenario: Shelved task stays out of the columns
- **GIVEN** the tasks `a 📅 2026-12-18 ⏰ 09:00` and `b 📅 2026-12-18 ⏰ 10:00 [shelved::yes]`
- **WHEN** "My week" is shown in the board layout
- **THEN** the column of 2026-12-18 shows `a` and not `b`, and "Shelved tasks" below the timeline shows `b`

#### Scenario: Drop from the shelf
- **GIVEN** the shelved task `b 📅 2026-12-18 [shelved::yes]`
- **WHEN** the user drops `b` from "Shelved tasks" on the 11:00 row of the column of 2026-12-16
- **THEN** `b` is no longer shelved and reads `📅 2026-12-16 ⏰ 11:00`

#### Scenario: Shelve from a chip
- **WHEN** the user chooses "Move to shelf" in the menu of the chip of `a`
- **THEN** `a` leaves its column, appears in "Shelved tasks" and keeps its date

#### Scenario: Subtasks from the shelf
- **GIVEN** the shelved task `p` with the subtask `s`
- **WHEN** the user drops `s` from "Shelved tasks" on the 10:00 row of the column of 2026-12-04
- **THEN** `s` is a top-level task with `📅 2026-12-04 ⏰ 10:00`, and `p` is still shelved

### Requirement: Shelved tasks card

While any top-level task is shelved, "My day" and "My week" SHALL show a collapsible card "Shelved
tasks" below their day cards, with the number of open shelved tasks and every shelved task whatever its date (also
undated ones), sorted by the current sort mode, filtered like the day cards by the search, the tag,
list and goal filters, the chosen context and "Hide completed", and
with group headers while "Groups" is on, like a day card.
Shelved tasks SHALL NOT appear on the day cards of "My day" and "My week"; other boards show them as
usual. Collapsing the card in one of the two boards collapses it in the other.
A task or batch selection dropped on the card SHALL be shelved and keep its dates and time; a subtask SHALL become a
top-level task (see task-operations "Drops that set what a card stands for"). The card SHALL NOT be shown for a drag
while nothing is shelved.

#### Scenario: Shelved task leaves its day
- **GIVEN** today is 2026-12-18 and the tasks `a 📅 2026-12-18` and `b 📅 2026-12-19 [shelved::yes]`
- **WHEN** "My day" is shown
- **THEN** today's card shows `a`, tomorrow's card shows no tasks and the card "Shelved tasks" below them shows `b` and the number 1

#### Scenario: Any date
- **GIVEN** the shelved tasks `a` without a date, `b 📅 2026-11-01` and `c 📅 2027-03-01`
- **WHEN** "My day" is shown
- **THEN** "Shelved tasks" shows `a`, `b` and `c`

#### Scenario: No shelved tasks
- **GIVEN** no task is shelved
- **THEN** "My day" shows no "Shelved tasks" card

#### Scenario: Collapse the shelf
- **WHEN** the user clicks the header of "Shelved tasks"
- **THEN** its tasks are hidden, and clicking again shows them

#### Scenario: Shelf in My week
- **GIVEN** today is 2026-12-18 and the tasks `a 📅 2026-12-18` and `b 📅 2026-12-19 [shelved::yes]`
- **WHEN** "My week" is shown
- **THEN** the card of 2026-12-19 shows no tasks and the card "Shelved tasks" below Sunday's card shows `b`

#### Scenario: Other boards
- **GIVEN** the shelved task `b 📅 2026-12-19 [shelved::yes]`
- **THEN** the list board of its list and "My month" on 2026-12-19 show `b`

#### Scenario: Drop on the shelf
- **GIVEN** "My day" with a shelved task and today's tasks `a`, `b ⏰ 09:00` and `c`
- **WHEN** the user drops `a` on "Shelved tasks", then the selection of `b` and `c`
- **THEN** the card is highlighted each time, all three are shelved with their date and time, and one undo takes `b` and `c` off the shelf

#### Scenario: No shelf during a drag
- **GIVEN** no task is shelved
- **WHEN** the user drags a task in "My day"
- **THEN** no "Shelved tasks" card is shown
