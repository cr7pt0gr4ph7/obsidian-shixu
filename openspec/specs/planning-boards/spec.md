# planning-boards Specification

## Purpose

Defines the date-based boards "My day", "My week", "My month" and "Schedule": which tasks appear on
which day, date navigation, progress, the completion heatmap, the hourly timeline and the drop
targets that reschedule tasks.

## Requirements

### Requirement: Tasks on a day

A top-level task SHALL appear on a day if its date is that day; a task with both a start date and
a later or equal date SHALL appear on every day from the start date to the date; a task with only a
start date SHALL appear on its start date. On today, open tasks with a date before today SHALL also
appear.

#### Scenario: Multi-day task
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **THEN** it appears on December 8, 9 and 10 in "My day" and "My week"

#### Scenario: Task on its date
- **GIVEN** the task `- [ ] a 📅 2026-12-09`
- **THEN** it appears on December 9 only

#### Scenario: Start date only
- **GIVEN** the task `- [ ] a 🛫 2026-12-08`
- **THEN** it appears on December 8 only

#### Scenario: Overdue tasks on today
- **GIVEN** today is 2026-12-18, an open task dated 2026-12-15 and a completed task dated 2026-12-15
- **THEN** the open task appears on today's card in "My day" and the completed task does not

#### Scenario: Overdue tasks only on today
- **GIVEN** today is 2026-12-18 and an open task dated 2026-12-15
- **THEN** it does not appear on the card of 2026-12-19

#### Scenario: Subtasks do not appear on their own
- **GIVEN** a task without a date with the subtask `- [ ] b 📅 2026-12-09`
- **THEN** no task appears on December 9

### Requirement: Multi-day progress badge

In a day-based board, a multi-day task SHALL show its range and its position on that day, e.g.
`12/8~12/10 · day 2/3`, followed by its time if set.

#### Scenario: Middle day
- **WHEN** the task above is shown on December 9
- **THEN** its badge reads `12/8~12/10 · day 2/3`

#### Scenario: Badge with time
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10 ⏰ 09:00`
- **WHEN** it is shown on December 10 in "My day"
- **THEN** its badge reads `12/8~12/10 · day 3/3` followed by the time 09:00

### Requirement: My day

"My day" SHALL show a stack of day cards starting at today (shifted by ‹ and ›, reset by "Today"),
for 1, 3 or 7 days as chosen with the "Today only" / "3 days" / "7 days" buttons (saved; 3 by
default). Each card SHALL show the date with "Today", "Tomorrow" or "In 2 days" where it applies,
the number of open tasks, a `+` button for a new task on that day and the day's tasks sorted by the
current sort mode.

#### Scenario: Day span
- **WHEN** the user clicks "7 days"
- **THEN** seven day cards are shown, also after a restart

#### Scenario: Navigate
- **WHEN** the user clicks › in "My day" with 3 days shown
- **THEN** the cards show tomorrow and the two days after it

#### Scenario: Three days by default
- **GIVEN** a new installation and today is 2026-12-18
- **WHEN** "My day" is shown
- **THEN** cards for 2026-12-18, 2026-12-19 and 2026-12-20 are shown, labeled "Today", "Tomorrow" and "In 2 days"

#### Scenario: Today only
- **WHEN** the user clicks "Today only"
- **THEN** only one day card is shown

#### Scenario: Back to today
- **GIVEN** the user clicked › twice
- **WHEN** the user clicks "Today"
- **THEN** the first card shows today again

#### Scenario: Previous day
- **WHEN** the user clicks ‹ in "My day"
- **THEN** the first card shows yesterday, without a "Today" label

#### Scenario: Card contents
- **GIVEN** tomorrow has two open tasks and one completed task, and "Hide completed" is off
- **THEN** tomorrow's card shows the date with "Tomorrow", the number 2, a `+` button and the three tasks sorted by the current sort mode

#### Scenario: New task on a day
- **WHEN** the user clicks `+` on the card of 2026-12-20
- **THEN** "New task" opens with the date 2026-12-20

### Requirement: Day cards

In "My day", cards after the first SHALL be collapsible. Each card SHALL be a drop target: tasks from
other days are rescheduled to it, tasks of the same day are moved to its end.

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

#### Scenario: Drop on the same day
- **GIVEN** the tasks `A` and `B` on today, in this order
- **WHEN** the user drops `A` on today's card
- **THEN** `A` is moved after `B`

#### Scenario: Reschedule notice
- **WHEN** the user drops a task of today on the card of tomorrow
- **THEN** a notice "Rescheduled to …" names the new date

### Requirement: Group headers in a day card

While the "Groups" toggle is on, the task rows of each day card in "My day" and "My week" and of
each day in the "My month" day stream SHALL get group headers in the same way as a group of task rows
in the list boards: a header before every row whose group differs from the row before it, "Other"
after a group for rows that match no rule, and no change to the order of the tasks.

#### Scenario: Headers in a day card
- **GIVEN** the rules "Header 1" (`#one`) and "Header 2" (`#two`), the "Groups" toggle on, and the tasks `Task 1` tagged `#one`, `Task 2` tagged `#two` and `Task 3`, all due today, in this order
- **THEN** today's card in "My day" shows "Header 1", `Task 1`, "Header 2", `Task 2`, "Other", `Task 3`
- **AND** the same headers are shown in today's card in "My week" and on today in the "My month" day stream

#### Scenario: No headers while the toggle is off
- **GIVEN** the same rules and tasks with the "Groups" toggle off
- **THEN** today's card shows no group headers
### Requirement: Shelved tasks card

While any top-level task is shelved, "My day" and "My week" SHALL show a collapsible card "Shelved
tasks" below their day cards, with the number of open shelved tasks and every shelved task whatever its date (also
undated ones), sorted by the current sort mode, filtered by the search and "Hide completed", and
with group headers while "Groups" is on, like a day card.
Shelved tasks SHALL NOT appear on the day cards of "My day" and "My week"; other boards show them as
usual. Collapsing the card in one of the two boards collapses it in the other.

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

### Requirement: Shelving from My day and My week

In "My day" and "My week", the menu of a top-level task SHALL offer "Move to shelf" just below "Move to tomorrow",
or "Move out of shelf" for a shelved task. In batch mode, the batch bar SHALL offer "Shelve", or
"Unshelve" when every selected task is shelved. Subtasks cannot be shelved.

#### Scenario: Move to shelf
- **WHEN** the user right-clicks the row of `a` on today's card and chooses "Move to shelf"
- **THEN** `a` moves to "Shelved tasks" and keeps its date

#### Scenario: Move out of shelf
- **WHEN** the user right-clicks the row of `a` in "Shelved tasks" and chooses "Move out of shelf"
- **THEN** `a` is shown on the card of its day again

#### Scenario: Shelve in My week
- **WHEN** the user right-clicks the row of `a` on a day card of "My week" and chooses "Move to shelf"
- **THEN** `a` moves to "Shelved tasks" below the week and keeps its date

#### Scenario: Only in My day and My week
- **WHEN** the user right-clicks a task in a list board or "My month"
- **THEN** the menu has no "Move to shelf"

#### Scenario: Shelve a selection
- **GIVEN** batch mode in "My day" or "My week" with `a` and `b` selected
- **WHEN** the user clicks "Shelve"
- **THEN** both tasks are shelved and a notice "Moved 2 tasks to the shelf" is shown

### Requirement: Day progress

The first card of "My day" SHALL show a progress bar with `done/total (pct%)` of that day's tasks
(completed / all, failed tasks count toward the total), with a tooltip. Clicking it (or Enter / Space
on it) SHALL show or hide the list of the day's completed and failed tasks; clicking one of them SHALL
open it in the detail drawer.

#### Scenario: Expand the done list
- **GIVEN** today has 4 tasks of which 1 is completed
- **THEN** the bar reads `1/4 (25%)`
- **WHEN** the user clicks the bar
- **THEN** the completed task is listed below it

#### Scenario: Failed tasks count toward the total
- **GIVEN** today has 4 tasks, of which 1 is completed and 1 is failed
- **THEN** the bar reads `1/4 (25%)`
- **WHEN** the user expands the bar
- **THEN** the completed and the failed task are listed below it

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

### Requirement: My week

"My week" SHALL show the seven days Monday to Sunday of the current week (shifted by ‹ and › by a
week, reset by "This week"), one card per day with weekday, date, a "today" marker, the number of
open tasks and a `+` button, with the same drop behavior as "My day".

#### Scenario: Week starts on Monday
- **GIVEN** today is Sunday 2026-12-06
- **THEN** "My week" shows Monday 2026-11-30 to Sunday 2026-12-06

#### Scenario: Navigate weeks
- **GIVEN** today is Friday 2026-12-18
- **WHEN** the user clicks › in "My week"
- **THEN** Monday 2026-12-21 to Sunday 2026-12-27 are shown
- **WHEN** the user clicks "This week"
- **THEN** Monday 2026-12-14 to Sunday 2026-12-20 are shown again

#### Scenario: Day card in My week
- **GIVEN** today is Friday 2026-12-18
- **THEN** the card of 2026-12-18 shows its weekday, its date, a "today" marker, the number of open tasks and a `+` button

#### Scenario: Drop in My week
- **WHEN** the user drops a task of Monday on Wednesday's card
- **THEN** the task is rescheduled to Wednesday

### Requirement: Scrolling to today

When "My day" or "My week" is opened (clicking it in the sidebar, also when it is already open, or
as the view's default section), the board SHALL scroll to today's card if it is shown. A card that
fits in the board's height SHALL be centered vertically; a taller card SHALL be scrolled so that its
top is at the top of the board.

#### Scenario: Scroll to today
- **GIVEN** today is Sunday and the week's cards do not all fit
- **WHEN** the user opens "My week"
- **THEN** Sunday's card is scrolled into view, centered vertically

#### Scenario: Tall today card
- **GIVEN** today's card in "My day" is taller than the board
- **WHEN** the user clicks "My day"
- **THEN** the top of today's card is at the top of the board

#### Scenario: Today not shown
- **GIVEN** "My week" shows next week
- **WHEN** the user clicks "My week"
- **THEN** the board does not scroll

### Requirement: My month heatmap

"My month" SHALL show a calendar of the month (weeks starting Monday) where each day is shaded in 5
levels by the number of tasks completed that day (0, 1, 2, 3–4, 5+), with a dot for days with open
tasks, a tooltip with both counts, a legend, the number of tasks completed in the month and the number
of active days (days with a completion). Completed tasks SHALL count on their completion date (or
their date if none). ‹, "This month" and › SHALL change the month; clicking a day SHALL select it.

#### Scenario: Heatmap level
- **WHEN** three tasks were completed on December 3
- **THEN** December 3 is shown at level 3 with the tooltip "2026-12-03: 3 done, 0 open"

#### Scenario: Heatmap levels
- **GIVEN** in December 2026 one task was completed on December 1, two on December 2, four on December 4 and six on December 5
- **THEN** December 1, 2, 4 and 5 are shown at levels 1, 2, 3 and 4, and days without completions at level 0

#### Scenario: Open dot
- **WHEN** an open task is dated December 22
- **THEN** December 22 shows a dot and its tooltip reads "2026-12-22: 0 done, 1 open"

#### Scenario: Month summary
- **GIVEN** in December 2026 three tasks were completed on December 3 and one on December 10
- **THEN** "My month" shows "4 done this month", "2 active days" and a legend from "Less" to "More"

#### Scenario: Counted on the completion date
- **GIVEN** a task dated 2026-12-01 that was completed on 2026-12-04 and a completed task dated 2026-12-06 without a completion date
- **THEN** December 4 and December 6 each count 1 completed task

#### Scenario: Weeks start on Monday
- **WHEN** "My month" shows December 2026
- **THEN** the calendar's first column is Monday and December 1, a Tuesday, is in the second column

#### Scenario: Change the month
- **GIVEN** "My month" shows December 2026
- **WHEN** the user clicks ›
- **THEN** January 2027 is shown
- **WHEN** the user clicks "This month"
- **THEN** the current month is shown again

#### Scenario: Click a day
- **WHEN** the user clicks December 20 in the calendar
- **THEN** December 20 is shown as selected

### Requirement: My month day stream

Next to the calendar, "My month" SHALL show a scrolling stream of day cards: every day of the month
that has tasks, plus the selected day and the days before and after it. Completed tasks SHALL be
listed on their completion date, open multi-day tasks on every day they cover, other tasks on their
date (or start date). Each card SHALL show "n done · m open", "n open" or "Free", and a `+` button.

#### Scenario: Free day
- **WHEN** the selected day has no tasks
- **THEN** its card is shown with "Free"

#### Scenario: Days in the stream
- **GIVEN** December 2026 has tasks only on December 5 and December 20 is selected
- **THEN** the stream shows the cards of December 5, 19, 20 and 21

#### Scenario: Placement in the stream
- **GIVEN** a task dated 2026-12-02 completed on 2026-12-04, an open task `🛫 2026-12-08 📅 2026-12-10` and an open task `🛫 2026-12-12`
- **THEN** the first task is listed on December 4, the second on December 8, 9 and 10, and the third on December 12

#### Scenario: Card badges
- **GIVEN** December 3 has 2 completed and 1 open task, and December 4 has 1 open task
- **THEN** the card of December 3 shows "2 done · 1 open" and that of December 4 shows "1 open"

#### Scenario: New task from a stream card
- **WHEN** the user clicks `+` on the card of December 9
- **THEN** "New task" opens with the date 2026-12-09

### Requirement: My month selection

Selecting a day SHALL scroll its card to the middle of the stream without scrolling the calendar.
"Completed only" SHALL limit the stream to completed tasks, without failed ones (see main-view
"Completed only in My month").

#### Scenario: Select a day
- **WHEN** the user clicks December 20 in the calendar
- **THEN** the stream scrolls to the card of December 20

#### Scenario: Calendar does not scroll
- **GIVEN** the calendar panel is scrolled
- **WHEN** the user clicks December 20
- **THEN** the card of December 20 is scrolled to the middle of the stream and the calendar keeps its scroll position

#### Scenario: Completed only limits the stream
- **GIVEN** December 3 has a completed, a failed and an open task
- **WHEN** the user turns "Completed only" on
- **THEN** the card of December 3 lists only the completed task

### Requirement: Month reports and drops

Days in the calendar and day cards in the stream SHALL accept dropped tasks, which are rescheduled to
that day. The header's "Report" button SHALL copy the shown month's report (see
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

### Requirement: Schedule timeline

"Schedule" SHALL show one day (today, shifted by ‹ and ›, reset by "Today") with an "All day / no
time" area for the day's tasks without a time and an hourly timeline from 07:00 to 23:00. Timed tasks
SHALL be placed in their hour, with times before 07:00 shown at 07:00 and after 23:00 at 23:00, sorted
by time, earliest first. Each event SHALL show a completion circle, its time and title, in its list's color.

#### Scenario: Untimed task
- **WHEN** a task today has no time
- **THEN** it is listed under "All day / no time"

#### Scenario: Early task
- **WHEN** a task today has `⏰ 06:30`
- **THEN** it is shown in the 07:00 row with the time 06:30

#### Scenario: Hours of the timeline
- **WHEN** "Schedule" is shown
- **THEN** the timeline has one row per hour from 07:00 to 23:00

#### Scenario: Late task
- **WHEN** a task today has `⏰ 23:45`
- **THEN** it is shown in the 23:00 row with the time 23:45

#### Scenario: Sorted by time
- **GIVEN** two tasks today at `⏰ 09:40` and `⏰ 09:10`
- **THEN** both are shown in the 09:00 row, 09:10 first

#### Scenario: Event appearance
- **GIVEN** a task `Standup ⏰ 09:30` today in the red list `Work`
- **THEN** its event shows a completion circle, `09:30` and `Standup`, in red

#### Scenario: Navigate days
- **WHEN** the user clicks › in "Schedule"
- **THEN** tomorrow's tasks are shown
- **WHEN** the user clicks "Today"
- **THEN** today's tasks are shown again

### Requirement: Current time in the schedule

On today, the current hour SHALL be highlighted with a line at the current minute, and the view SHALL scroll to
it when opened.

#### Scenario: Current hour
- **GIVEN** it is 14:30 and "Schedule" shows today
- **WHEN** the user opens "Schedule"
- **THEN** the 14:00 row is highlighted with a line halfway down and scrolled into view

#### Scenario: Other day
- **GIVEN** "Schedule" shows tomorrow
- **THEN** no hour is highlighted and no current-time line is shown

### Requirement: Schedule interactions

Clicking an empty hour slot SHALL open "New task" with that day and hour. Dropping a task on an hour
slot SHALL set its date to the shown day and its time to the full hour, with a notice. Clicking an
event SHALL open it in the detail drawer and its circle SHALL complete or reopen it.

#### Scenario: Drag to schedule
- **WHEN** the user drops an untimed task on the 14:00 slot
- **THEN** the task gets the shown date and `⏰ 14:00`

#### Scenario: Click an empty slot
- **GIVEN** "Schedule" shows 2026-12-19
- **WHEN** the user clicks the empty part of the 15:00 slot
- **THEN** "New task" opens with the date 2026-12-19 and the time 15:00

#### Scenario: Drop notice and full hour
- **WHEN** the user drops a task with `⏰ 09:20` on the 16:00 slot
- **THEN** the task's time becomes 16:00 and the notice "Scheduled for 16:00" is shown

#### Scenario: Click an event
- **WHEN** the user clicks an event
- **THEN** the task opens in the detail drawer

#### Scenario: Complete from the timeline
- **WHEN** the user clicks the circle of an open event
- **THEN** the task is completed, and clicking the circle again reopens it

### Requirement: Planned time of a day

The header of a day card in "My day" and "My week" SHALL show the planned time of the day: the sum of
the estimates of the day's open top-level tasks, each as shown on its row (see task-rows "Time on
rows"), as `<time> planned`. A day whose open tasks have no estimate SHALL show nothing. Shelved
tasks SHALL NOT count.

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
