# planning-boards Specification

## Purpose

Defines the date-based boards "My day", "My week", "My month" and "Schedule": which tasks appear on
which day, date navigation, progress, the completion heatmap, the hourly timeline and the drop
targets that reschedule tasks.

## Requirements

### Requirement: Tasks on a day

A top-level task SHALL appear on a day if its date is that day; a task with both a start date and
a later or equal date SHALL appear on every day from the start date to the date; a task with only a
start date SHALL appear on its start date. A task with a deadline (`🗓️`) but neither a date nor a
start date (a deadline-only task) SHALL appear on the day of its deadline; the deadline of a task
that has a date or a start date SHALL NOT place it on any day. A completed or failed task with neither a date, a
start date nor a deadline SHALL appear on the day of its completion date (`✅`, `❌`); without that date it SHALL
appear on no day. A completed or failed task that has any of these dates SHALL appear on the days it is planned for and
also on the day of its completion date, so that a day shows both what was planned for it and what was done on it (see
"Completed tasks of a day"). The planned days SHALL count wherever the plugin sorts or filters tasks by day (the sort modes, the
quick filter "Today", the matrix's date filters, `date:` in a search and `date` in the API); the completion date of a task with a plan SHALL NOT count there. On today, open tasks with a date
before today, and open deadline-only tasks whose deadline is before today, SHALL also appear in "My
day", "My week", "Schedule" and the Today panel, except day-off tasks (see "Days off"); "My month"
SHALL list them on their own days only (see "My month day stream").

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
- **GIVEN** today is 2026-12-18, an open task dated 2026-12-15 and a task dated 2026-12-15 that was completed on that day
- **THEN** the open task appears on today's card in "My day" and the completed task does not

#### Scenario: Overdue tasks in My month
- **GIVEN** today is 2026-12-18 and an open task dated 2026-12-15
- **THEN** "My month" lists it on December 15 and not on December 18

#### Scenario: Overdue tasks only on today
- **GIVEN** today is 2026-12-18 and an open task dated 2026-12-15
- **THEN** it does not appear on the card of 2026-12-19

#### Scenario: Subtasks do not appear on their own
- **GIVEN** a task without a date with the subtask `- [ ] b 📅 2026-12-09`
- **THEN** no task appears on December 9

#### Scenario: Past day-off task is not on today
- **GIVEN** today is 2026-12-21, the day-off tag is `off` and the open task `- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16`
- **THEN** it appears on the cards of December 15 and 16 and not on today's card

#### Scenario: Task with a date and a deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **THEN** it appears on December 8 only, in "My day", "My week", "My month" and "Schedule"

#### Scenario: Deadline-only task
- **GIVEN** the task `- [ ] Tax return 🗓️ 2026-12-11`
- **THEN** it appears on December 11 only

#### Scenario: Multi-day task with a deadline
- **GIVEN** the task `- [ ] Draft 🛫 2026-12-08 📅 2026-12-09 🗓️ 2026-12-11`
- **THEN** it appears on December 8 and 9, and not on December 10 or 11

#### Scenario: Passed deadline on today
- **GIVEN** today is 2026-12-18 and the open task `- [ ] Tax return 🗓️ 2026-12-15`
- **THEN** it appears on today's card in "My day" and not on the card of 2026-12-19

#### Scenario: Completed task without a date
- **GIVEN** today is 2026-12-18 and the tasks `- [x] a ✅ 2026-12-18`, `- [-] b ❌ 2026-12-18` and `- [x] c ✅ 2026-12-16`
- **THEN** `a` and `b` appear on December 18 and `c` on December 16, in "My day", "My week", "My month" and "Schedule"

#### Scenario: Completed task with a date
- **GIVEN** the tasks `- [x] a 📅 2026-12-15 ✅ 2026-12-18` and `- [x] b 🗓️ 2026-12-16 ✅ 2026-12-18`
- **THEN** in "My day", "My week", "My month" and "Schedule" `a` appears on December 15 and 18 and `b` on December 16 and 18, and on no other day

#### Scenario: Completing an overdue task
- **GIVEN** today is 2026-12-18, automatic postponing is off and the open task `a 📅 2026-12-15` is on today's card in "My day"
- **WHEN** the user completes it
- **THEN** it is among the completed tasks of today's card, and still on the card of December 15

#### Scenario: Task completed ahead of its date
- **GIVEN** today is 2026-12-18 and the task `- [x] a 📅 2026-12-20 ✅ 2026-12-18`
- **THEN** it appears on December 18 and 20

#### Scenario: Multi-day task completed after its last day
- **GIVEN** the task `- [x] a 🛫 2026-12-14 📅 2026-12-15 ✅ 2026-12-18`
- **THEN** it appears on December 14, 15 and 18, and not on December 16 or 17

#### Scenario: Filters ask for the planned day
- **GIVEN** today is 2026-12-18 and the task `- [x] a 📅 2026-12-15 ✅ 2026-12-18`
- **THEN** the search `date:today` does not find it

#### Scenario: Completed task without any date
- **GIVEN** the task `- [x] a`
- **THEN** it appears on no day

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

"My day" SHALL show the days starting at today (shifted by ‹ and ›, reset by "Today"), for 1, 3 or
7 days as chosen with the "Today only" / "3 days" / "7 days" buttons (saved; 3 by default). In the
list layout (see "Planning board layouts") the days SHALL be a stack of day cards. Each card SHALL
show the date with "Today", "Tomorrow" or "In 2 days" where it applies,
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

### Requirement: Shown day of each board

"My day", "My week", "Schedule" and "My month" SHALL each keep the day, week or month they were moved
to until the view is closed; moving one of them SHALL NOT move another.

#### Scenario: Moving My week leaves My day
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks › in "My week" and then opens "My day"
- **THEN** the first card of "My day" is 2026-12-18
- **WHEN** the user clicks › twice in "My day" and opens "My week" again
- **THEN** "My week" still shows Monday 2026-12-21 to Sunday 2026-12-27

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

### Requirement: Group headers in a day card

Unless the "Groups" button is set to "No grouping", the task rows of each day card in "My day" and "My week" and of
each day in the "My month" day stream SHALL get group headers in the same way as a group of task rows
in the list boards (see list-boards "Group headers in a task group" and "Grouping by context or list"): a header before
every row whose group differs from the row before it, "Other" after a group for rows that match no rule, and no change to
the order of the tasks.

#### Scenario: Headers in a day card
- **GIVEN** the rules "Header 1" (`#one`) and "Header 2" (`#two`), "Group by grouping rules" chosen, and the tasks `Task 1` tagged `#one`, `Task 2` tagged `#two` and `Task 3`, all planned for today, in this order
- **THEN** today's card in "My day" shows "Header 1", `Task 1`, "Header 2", `Task 2`, "Other", `Task 3`
- **AND** the same headers are shown in today's card in "My week" and on today in the "My month" day stream

#### Scenario: No headers without grouping
- **GIVEN** the same rules and tasks with "No grouping"
- **THEN** today's card shows no group headers

### Requirement: Completed tasks of a day

The completed and failed tasks of a day (see "Tasks on a day") SHALL be listed in up to three areas, in this order, both
in the list below the progress bar and, while "Hide completed" is off, below the open tasks of a day card in "My day",
"My week" and "My month":

- "Planned earlier, completed this day": completed or failed on the day, with a plan that ended before it;
- "Completed this day": completed or failed on the day they were planned for, ahead of their plan or without one, and
  tasks planned for the day without a completion date;
- "Completed on another day": planned for the day, completed or failed before or after it.

Each area with tasks SHALL have its heading; without a task in the first and the last area there SHALL be no heading. The
sort mode and group headers SHALL apply inside each area. A task can be on several days, in another area on each, but
SHALL be in one area of a day only.

A task of the first area SHALL have a history icon (`history`) in place of its check mark or cross and one of the last
area a clock with a clockwise arrow (`rotate-cw-clock`), green for a completed and red for a failed task, also in the
timeline and in "Schedule", which have no areas. The row of a task of the first area SHALL also name the day it was
planned for.

The tooltip of a heading SHALL say which tasks the area holds; the heading SHALL still be named by its text. The
tooltip of the check mark, cross or icon of a completed or failed task on a day SHALL be "Originally planned for <date>"
in the first area and "Completed on <date>" or "Failed on <date>" in the others, and as without a day while the task has
no completion date.

In the list below the progress bar the lines of the first area SHALL show the planned date and those of the last the
completion date.

#### Scenario: Three areas
- **GIVEN** today is 2026-12-18 and the tasks `- [x] late 📅 2026-12-15 ✅ 2026-12-18`, `- [x] done 📅 2026-12-18 ✅ 2026-12-18`, `- [x] ahead 📅 2026-12-20 ✅ 2026-12-18` and `- [x] before 📅 2026-12-18 ✅ 2026-12-17`
- **WHEN** the user expands the progress bar of today in "My day"
- **THEN** it lists `late` under "Planned earlier, completed this day", `ahead` and `done` under "Completed this day" and `before` under "Completed on another day"

#### Scenario: Task in different areas of two days
- **GIVEN** the task `- [x] late 📅 2026-12-15 ✅ 2026-12-18` and "Hide completed" off
- **THEN** in "My week" the card of December 15 lists it under "Completed on another day" and the card of December 18 under "Planned earlier, completed this day"

#### Scenario: No headings on an ordinary day
- **GIVEN** every completed task of the day was planned for it and completed on it
- **THEN** they are listed without a heading

#### Scenario: Icons for tasks closed on another day
- **GIVEN** today is 2026-12-18 and the tasks `- [x] a 📅 2026-12-15 ✅ 2026-12-18` and `- [-] b 📅 2026-12-15 ❌ 2026-12-18`
- **THEN** today's card shows a green history icon at `a` and a red one at `b`, and the card of December 15 shows a clock with a clockwise arrow at both, green at `a` and red at `b`

#### Scenario: Tooltips of the icons
- **GIVEN** the same tasks and `- [x] c 📅 2026-12-18 ✅ 2026-12-18`
- **THEN** on today's card the tooltip of the icon is "Originally planned for 2026-12-15 Tue" at `a` and `b` and "Completed on 2026-12-18 Fri" at `c`, and on the card of December 15 it is "Completed on 2026-12-18 Fri" at `a` and "Failed on 2026-12-18 Fri" at `b`

#### Scenario: Tooltips of the headings
- **WHEN** the user points at the heading "Completed on another day"
- **THEN** its tooltip says "Tasks planned for this day that were completed or failed on an earlier or later day"

#### Scenario: Icon in the timeline and Schedule
- **GIVEN** the same tasks and "Hide completed" off
- **THEN** the timeline and "Schedule" show the history icon at both on December 18, and the timeline shows the clock with a clockwise arrow at both on December 15

### Requirement: Shelved tasks card

While any top-level task is shelved, "My day" and "My week" SHALL show a collapsible card "Shelved
tasks" below their day cards, with the number of open shelved tasks and every shelved task whatever its date (also
undated ones), sorted by the current sort mode, filtered like the day cards by the search, the tag,
list and goal filters, the chosen context and "Hide completed", and
with the group headers chosen with "Groups", like a day card.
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

### Requirement: Day progress bar

The first card of "My day" SHALL show a progress bar with `done/total (pct%)` of that day's tasks,
with a tooltip. `done` SHALL be the day's completed tasks, whichever area they are listed in (see "Completed tasks of a
day"). `total` SHALL be the completed tasks and the open tasks that can be
finished that day: without failed tasks, without blocked and waiting tasks (see task-dependencies "Actionable tasks") and without
open multi-day tasks whose date is after that day. The bar SHALL be hidden while `total` is 0 and the day has no failed task. Clicking the bar (or
Enter / Space on it) SHALL show or hide the list of the day's completed and failed tasks in their areas, one slim line each with a
check mark or cross, the title (links as their text) and the list; clicking one of them, or Enter / Space on it, SHALL open it in the detail drawer.

#### Scenario: Expand the done list
- **GIVEN** today has 4 tasks of which 1 is completed
- **THEN** the bar reads `1/4 (25%)`
- **WHEN** the user clicks the bar
- **THEN** the completed task is listed below it

#### Scenario: Completing an overdue task moves the bar
- **GIVEN** automatic postponing is off and today has an overdue task and a task of today, both open, so that the bar reads `0/2 (0%)`
- **WHEN** the user completes the overdue task
- **THEN** the bar reads `1/2 (50%)`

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

### Requirement: My week

"My week" SHALL show the seven days Monday to Sunday of the current week (shifted by ‹ and › by a
week, reset by "This week"). In the list layout (see "Planning board layouts") it SHALL show one card per
day with weekday, date, a "today" marker, the number of open tasks and a `+` button, with the same
drop behavior as "My day".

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

### Requirement: Week report

The header of "My week" SHALL have a "Report" button that copies the weekly report of the shown week, in both layouts
(see statistics-and-reports "Weekly report"). On phones the `⋯` menu SHALL offer it as "Copy weekly report".

#### Scenario: Report of the shown week
- **GIVEN** today is Friday 2026-12-18 and "My week" shows Monday 2026-12-07 to Sunday 2026-12-13
- **WHEN** the user clicks "Report"
- **THEN** the clipboard holds the report headed `## Weekly report · 2026-12-07 ~ 2026-12-13` and the notice "Weekly report copied to clipboard" is shown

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
that has tasks or, while events are shown, calendar events (see calendar-events "Events in My
month"), plus the selected day and the days before and after it. Completed and failed tasks SHALL be
listed on their completion date and on the days they were planned for (see "Tasks on a day"), open multi-day tasks on
every day they cover, other tasks on their date (or start date). In "n done" and in the calendar a completed task SHALL
count on its completion date only. Each card SHALL show "n done · m open" or "n open" for its tasks ("0 done" when it only lists tasks completed on
another day or failed ones), followed by "k events" ("1
event") while it shows calendar events, or "Free" when it has neither tasks nor shown events, and a
`+` button.

#### Scenario: Free day
- **WHEN** the selected day has no tasks and no calendar events
- **THEN** its card is shown with "Free"

#### Scenario: Day with events only
- **GIVEN** December 12 has no tasks and two calendar events, and events are shown
- **THEN** the stream shows a card for December 12 that reads "2 events" instead of "Free"

#### Scenario: Tasks and events
- **GIVEN** December 3 has 2 completed tasks, 1 open task and 1 calendar event
- **THEN** its card shows "2 done · 1 open · 1 event"

#### Scenario: Events hidden
- **GIVEN** December 12 has no tasks and two calendar events, and the user chose "Hide events"
- **THEN** December 12 gets no card unless it is the selected day or next to it, and its card then reads "Free"

#### Scenario: Days in the stream
- **GIVEN** December 2026 has tasks only on December 5 and December 20 is selected
- **THEN** the stream shows the cards of December 5, 19, 20 and 21

#### Scenario: Placement in the stream
- **GIVEN** a task dated 2026-12-02 completed on 2026-12-04, an open task `🛫 2026-12-08 📅 2026-12-10` and an open task `🛫 2026-12-12`
- **THEN** the first task is listed on December 2 and 4, the second on December 8, 9 and 10, and the third on December 12

#### Scenario: Card badges
- **GIVEN** December 3 has 2 completed and 1 open task, and December 4 has 1 open task
- **THEN** the card of December 3 shows "2 done · 1 open" and that of December 4 shows "1 open"

#### Scenario: Card of a day whose task was done later
- **GIVEN** the only task is `- [x] a 📅 2026-12-02 ✅ 2026-12-04`
- **THEN** the card of December 2 lists it and shows "0 done", that of December 4 shows "1 done", and the calendar marks December 4 only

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

### Requirement: Schedule timeline

"Schedule" SHALL show one day (today, shifted by ‹ and ›, reset by "Today") with an "All day / no
time" area for the day's tasks without a time and an hourly timeline from 07:00 to 23:00. Timed tasks
SHALL be placed in their hour, with times before 07:00 shown at 07:00 and after 23:00 at 23:00, sorted
by time, earliest first. Each event SHALL show a completion circle, its time and title, in its list's color.
The number next to "All day / no time" SHALL count the open tasks listed there (see also "Days off").

#### Scenario: Untimed task
- **WHEN** a task today has no time
- **THEN** it is listed under "All day / no time"

#### Scenario: Open tasks counted
- **GIVEN** "Hide completed" is off, with an open and a completed task without a time today
- **THEN** both are listed under "All day / no time" and the number next to it is 1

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

### Requirement: Task menu of a schedule event

Right-clicking or long-pressing an event of "Schedule" SHALL open the task menu, as on the rows under
"All day / no time". On hover or focus an event SHALL show a `⋯` button that opens the same menu.

#### Scenario: Task menu of an event
- **WHEN** the user right-clicks the event `Standup ⏰ 09:30`
- **THEN** the task menu of `Standup` opens
- **WHEN** the user hovers the event
- **THEN** it shows a `⋯` button that opens the same menu

#### Scenario: Long-press on an event
- **GIVEN** a touch device
- **WHEN** the user long-presses the event `Standup ⏰ 09:30`
- **THEN** the task menu of `Standup` opens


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

### Requirement: Day complete

With the setting 'Show "Day complete" line' on (see settings, "Motivation settings"), the card of today
in "My day" SHALL show the line "Day complete · N done" as the first thing in its body, in place of
the hint for a card without tasks, while today is complete. Today SHALL be complete when at least
one top-level task on today (see "Tasks on a day") is completed and none that ends today is open;
an open multi-day task whose date is after today SHALL NOT keep the day open, and neither SHALL a
failed task. N SHALL be the number of completed top-level tasks on today. Shelved tasks SHALL NOT
count. The line SHALL NOT depend on the search, the tag and list filters, the chosen context or
"Hide completed". When today becomes complete while "My day" is shown, a check mark in front of
the line SHALL be drawn once (about 600 ms); it SHALL be shown without the drawing when the view
opens on a complete day, when the day becomes complete again on the same date, and when the system
asks for reduced motion. No notice, popup or sound SHALL accompany the line, and no other card and
no other board SHALL show it.

#### Scenario: Last task of the day
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-21`
- **WHEN** the user completes `b` in "My day"
- **THEN** today's card shows "Day complete · 2 done" with a check mark that is drawn once

#### Scenario: Open task left
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-21`
- **THEN** today's card does not show "Day complete"

#### Scenario: Overdue task keeps the day open
- **GIVEN** today is 2026-12-21, automatic postponing is off, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-18`
- **THEN** today's card does not show "Day complete"

#### Scenario: Nothing completed
- **GIVEN** today is 2026-12-21 and no task is dated today
- **THEN** today's card shows the hint for a card without tasks and not "Day complete"

#### Scenario: Only failed tasks
- **GIVEN** today is 2026-12-21 and the only task on today is `- [-] a 📅 2026-12-21 ❌ 2026-12-21`
- **THEN** today's card does not show "Day complete"

#### Scenario: Failed task does not keep the day open
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [-] b 📅 2026-12-21 ❌ 2026-12-21`
- **THEN** today's card shows "Day complete · 1 done"

#### Scenario: Running multi-day task
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** today's card shows "Day complete · 1 done" above the row of `b`

#### Scenario: Multi-day task on its last day keeps the day open
- **GIVEN** today is 2026-12-22, with `- [x] a 📅 2026-12-22 ✅ 2026-12-22` and `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** today's card does not show "Day complete"

#### Scenario: Repeating task
- **GIVEN** today is 2026-12-21 and the only open task on today is `- [ ] Review 📅 2026-12-21 🔁 every day`
- **WHEN** the user completes it
- **THEN** today's card shows "Day complete · 1 done", and the next occurrence is on the card of 2026-12-22

#### Scenario: Shelved task
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-21 [shelved::yes]`
- **THEN** today's card shows "Day complete · 1 done"

#### Scenario: Subtasks do not count
- **GIVEN** today is 2026-12-21 and the only task on today is the completed task `a` with two completed subtasks
- **THEN** today's card shows "Day complete · 1 done"

#### Scenario: Filters do not complete the day
- **GIVEN** today is 2026-12-21, with `- [x] a #work 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b #home 📅 2026-12-21`
- **WHEN** the user filters by `#work`
- **THEN** the progress bar reads `1/1 (100%)` and today's card does not show "Day complete"

#### Scenario: Chosen context does not complete the day
- **GIVEN** today is 2026-12-21, the context `Work` with the tag `work`, with `- [x] a #work 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b #home 📅 2026-12-21`
- **WHEN** the user chooses `Work`
- **THEN** today's card does not show "Day complete"

#### Scenario: Hide completed
- **GIVEN** today is complete with 3 completed tasks and "Hide completed" is on
- **THEN** today's card shows "Day complete · 3 done" in place of the hint for a card without tasks

#### Scenario: New task after the day is complete
- **GIVEN** today's card shows "Day complete · 2 done"
- **WHEN** the user adds an open task dated today
- **THEN** the line is no longer shown
- **WHEN** the user completes that task
- **THEN** the line reads "Day complete · 3 done" and the check mark is not drawn again

#### Scenario: Opening the view on a complete day
- **GIVEN** today is complete
- **WHEN** the user opens the Quiet Tasks view on "My day"
- **THEN** the line is shown with its check mark, without the drawing

#### Scenario: Reduced motion
- **GIVEN** the system asks for reduced motion
- **WHEN** the user completes the last open task of today
- **THEN** the line appears with its check mark, without the drawing

#### Scenario: Only today's card
- **GIVEN** today is 2026-12-21 and "My day" shows 3 days, where the only task of 2026-12-22 is completed
- **THEN** the card of 2026-12-22 does not show "Day complete"

#### Scenario: Today as the second card
- **GIVEN** today is complete and the user clicked ‹ once in "My day"
- **THEN** the second card, today's, shows the line and the first card does not

#### Scenario: Next day
- **GIVEN** today's card shows "Day complete · 2 done" on 2026-12-21
- **WHEN** the date changes to 2026-12-22
- **THEN** within a minute the card of 2026-12-22 is today's card and shows the line only if that day is complete

#### Scenario: Phone
- **GIVEN** today is complete and the view is 400 pixels wide
- **THEN** today's card shows the line as on the desktop, and the header is unchanged

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese and today is complete with 7 completed tasks
- **THEN** the line reads "今日已完成 · 共 7 项"

#### Scenario: Setting off
- **GIVEN** 'Show "Day complete" line' is off and today is complete
- **THEN** today's card does not show the line

### Requirement: Days off

With a tag set under "Day-off tag" (see settings, "Streak settings"), a top-level task that has
exactly that tag, is open or completed and has a date SHALL be a day-off task, and every day it
appears on by its dates (see "Tasks on a day") SHALL be a day off. A day-off task SHALL be shown as
a row on those days like any task. It SHALL NOT count in the number of open tasks of a day (in "My day",
"My week", their timeline, the Today panel, "Schedule" and the cards and calendar of "My month"), in
the day progress or in "Day complete". Without a tag set, no task SHALL be a day-off task.

#### Scenario: Vacation
- **GIVEN** the day-off tag is `off` and the task `- [ ] Vacation #off 🛫 2026-12-24 📅 2026-12-31`
- **THEN** December 24 to 31 are days off, and the task is shown as a row on each of their cards

#### Scenario: Single day off
- **GIVEN** the day-off tag is `off` and the task `- [ ] Sick #off 📅 2026-12-16`
- **THEN** December 16 is a day off

#### Scenario: Not counted in the card
- **GIVEN** today is 2026-12-21, the day-off tag is `off`, with `- [ ] Holiday #off 📅 2026-12-21` and `- [x] a 📅 2026-12-21 ✅ 2026-12-21`
- **THEN** today's card shows the open number 0, the progress bar reads `1/1 (100%)` and "Day complete · 1 done" is shown above the row of `Holiday`

#### Scenario: Not counted on the other boards
- **GIVEN** today is 2026-12-21, the day-off tag is `off`, with `- [ ] Holiday #off 📅 2026-12-21` and `- [ ] a 📅 2026-12-21`
- **THEN** the card of 2026-12-21 in "My week" and in the Today panel shows the open number 1, and in "My month" it shows "1 open"

#### Scenario: Failed day-off task
- **GIVEN** the day-off tag is `off` and the task `- [-] Vacation #off 📅 2026-12-16 ❌ 2026-12-10`
- **THEN** December 16 is not a day off

#### Scenario: Subtask with the tag
- **GIVEN** the day-off tag is `off` and the task `- [ ] Plan 📅 2026-12-16` with the subtask `- [ ] rest #off`
- **THEN** December 16 is not a day off

#### Scenario: Sub-tag does not match
- **GIVEN** the day-off tag is `off` and the task `- [ ] a #off/later 📅 2026-12-16`
- **THEN** December 16 is not a day off

#### Scenario: Undated task with the tag
- **GIVEN** the day-off tag is `off` and the task `- [ ] Someday #off`
- **THEN** no day is a day off because of it

#### Scenario: No tag set
- **GIVEN** "Day-off tag" is empty and the task `- [ ] Vacation #off 📅 2026-12-16`
- **THEN** December 16 is not a day off and the task counts like any other

### Requirement: Streak at risk

With the setting "Evening streak reminder" on, the card of today in "My
day" SHALL show the line "N-day streak · complete a task today to keep it" at the top of its body
while all of these hold: the local time is 18:00 or later; the streak (see statistics-and-reports,
"Streak and open tasks cards") is N days with N at least 3; no top-level task was completed today;
and a day without a completion would end the streak, that is, today is not a rest day or a day off
and is not bridged by "Allow one missed day a week". The streak of the line SHALL count all tasks,
whatever search, filter or context is chosen. The line SHALL appear within a minute of 18:00 while
the view is open and SHALL go when a task is completed. No notice SHALL be shown.

#### Scenario: Evening without a completion
- **GIVEN** it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card shows "3-day streak · complete a task today to keep it"

#### Scenario: Before the evening
- **GIVEN** it is Thursday 2026-12-17 at 17:30, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line
- **WHEN** the time reaches 18:00 with "My day" open
- **THEN** within a minute the line is shown

#### Scenario: Completing a task
- **GIVEN** today's card shows the streak line
- **WHEN** the user completes a task
- **THEN** the line is no longer shown

#### Scenario: Short streak
- **GIVEN** it is Thursday 2026-12-17 at 19:00, tasks were completed on December 15 and 16 only
- **THEN** today's card does not show the line

#### Scenario: Rest day
- **GIVEN** "Rest days" has Saturday and Sunday, it is Saturday 2026-12-19 at 19:00, tasks were completed on December 16, 17 and 18 and none today
- **THEN** today's card does not show the line

#### Scenario: Day off
- **GIVEN** the day-off tag is `off`, the task `- [ ] Sick #off 📅 2026-12-17`, it is 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line

#### Scenario: Missed day still available
- **GIVEN** "Allow one missed day a week" is on, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line

#### Scenario: Missed day already used
- **GIVEN** "Allow one missed day a week" is on, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 11, 12, 13, 14 and 16, none on December 15 and none today
- **THEN** today's card shows "5-day streak · complete a task today to keep it"

#### Scenario: Chosen context
- **GIVEN** the context `Work` with the tag `work` is chosen, it is Thursday 2026-12-17 at 19:00, and `#home` tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card shows "3-day streak · complete a task today to keep it"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** the line reads "已连续 3 天 · 今天完成一项即可延续"

#### Scenario: Reminder off
- **GIVEN** "Evening streak reminder" is off, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line

### Requirement: Daily goal ring

With "Show daily goal" set to N tasks a day (see settings, "Daily goal setting"), the header of today's
card in "My day" SHALL show a ring next to the number of open tasks. The ring SHALL be filled by the
share of N that the top-level tasks completed today make up, whatever their dates, and SHALL be
closed with a check mark from N completions on, looking the same for any larger number. Its tooltip
and accessible label SHALL read "Daily goal: D of N done" below the goal and "Daily goal reached"
from it on. Subtasks and day-off tasks (see "Days off") SHALL NOT count. The ring SHALL NOT depend
on the search, the tag and list filters or the chosen context. Other day cards SHALL NOT show a
ring, and reaching the goal SHALL NOT show a notice. With "Show daily goal" off, no ring SHALL be shown.

#### Scenario: Below the goal
- **GIVEN** today is 2026-12-21, the daily goal is 5 and 3 tasks were completed today
- **THEN** today's card header shows a ring filled to three fifths with the tooltip "Daily goal: 3 of 5 done"

#### Scenario: Goal reached
- **GIVEN** today is 2026-12-21, the daily goal is 5 and 4 tasks were completed today
- **WHEN** the user completes another task
- **THEN** the ring is closed with a check mark and its tooltip reads "Daily goal reached"

#### Scenario: Beyond the goal
- **GIVEN** the daily goal is 5 and 8 tasks were completed today
- **THEN** the ring looks as it does for 5 and its tooltip reads "Daily goal reached"

#### Scenario: Nothing completed yet
- **GIVEN** the daily goal is 3 and nothing was completed today
- **THEN** the ring is empty with the tooltip "Daily goal: 0 of 3 done"

#### Scenario: Task of another day completed today
- **GIVEN** today is 2026-12-21 and the daily goal is 1
- **WHEN** the user completes `- [ ] a 📅 2026-12-23`
- **THEN** the ring of today's card is closed

#### Scenario: Reopening a task
- **GIVEN** the daily goal is 2 and 2 tasks were completed today
- **WHEN** the user reopens one of them
- **THEN** the ring is half filled with the tooltip "Daily goal: 1 of 2 done"

#### Scenario: Subtasks do not count
- **GIVEN** the daily goal is 3 and today the user completed one task with two completed subtasks
- **THEN** the tooltip reads "Daily goal: 1 of 3 done"

#### Scenario: Filters do not change the ring
- **GIVEN** the daily goal is 3, and today `a #work`, `b #home` and `c #home` were completed
- **WHEN** the user filters by `#work`, or chooses a context with the tag `work`
- **THEN** the ring is closed

#### Scenario: Only today's card
- **GIVEN** the daily goal is 3 and "My day" shows 3 days
- **THEN** only today's card shows a ring

#### Scenario: Phone
- **GIVEN** the daily goal is 3 and the view is 400 pixels wide
- **THEN** the ring is shown in today's card header as on the desktop, and the phone header is unchanged

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, the daily goal is 5 and 3 tasks were completed today
- **THEN** the tooltip reads "每日目标：已完成 3/5 项", and "已达成每日目标" once 5 are completed

#### Scenario: Goal off
- **GIVEN** "Show daily goal" is "Off"
- **THEN** no day card shows a ring

### Requirement: Goal days in the heatmap

With "Show daily goal" set to N tasks a day, a day of the "My month" calendar whose number of completed
tasks, as the heatmap counts them, is at least N SHALL carry a marker in addition to its shading,
the same for any such number; its tooltip SHALL end with "· goal reached"; and the legend SHALL
explain the marker as "Goal reached". Completed day-off tasks SHALL NOT count toward N. The shading
levels SHALL stay as in "My month heatmap". Days SHALL be judged by the goal as it is set now. With
"Show daily goal" off, the calendar, its tooltips and its legend SHALL be as without this requirement.

#### Scenario: Goal day
- **GIVEN** the daily goal is 3, and 3 tasks were completed on December 3 and 2 on December 4
- **THEN** December 3 is shown at level 3 with a marker and the tooltip "2026-12-03: 3 done, 0 open · goal reached", and December 4 at level 2 without a marker

#### Scenario: Same marker beyond the goal
- **GIVEN** the daily goal is 3, and 3 tasks were completed on December 3 and 12 on December 5
- **THEN** December 3 and December 5 carry the same marker

#### Scenario: Legend
- **GIVEN** the daily goal is 3
- **THEN** the legend shows the marker with "Goal reached" next to "Less" … "More"

#### Scenario: Changing the goal
- **GIVEN** the daily goal is 3 and 3 tasks were completed on December 3
- **WHEN** the user sets "Show daily goal" to 5
- **THEN** December 3 no longer carries a marker

#### Scenario: Chosen context
- **GIVEN** the daily goal is 2, the context `Work` with the tag `work`, and on December 3 one `#work` task and one `#home` task were completed
- **WHEN** the user chooses `Work`
- **THEN** December 3 is shown at level 1 without a marker

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese and the daily goal is 3
- **THEN** the legend names the marker "达成目标"

#### Scenario: Goal off
- **GIVEN** "Show daily goal" is "Off" and 3 tasks were completed on December 3
- **THEN** December 3 has no marker, its tooltip reads "2026-12-03: 3 done, 0 open" and the legend has no marker entry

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

The plugin SHALL propose times by this rule, using the settings "Working hours",
"Default task length in minutes" and "Break duration between tasks in minutes" (see settings "Day planning settings"):

- Tasks to place: the open top-level tasks listed for the shown day that have no time or a
  proposed time, except shelved tasks, blocked and waiting tasks (see the capabilities
  `task-dependencies` and `waiting-for`) and multi-day tasks whose date is after the shown day. They
  SHALL be taken in the order "All day / no time" lists tasks in the current sort mode.
- Length of a task to place: its estimate as shown on its row (see task-rows "Time on rows") less the
  time spent, but at least 5 minutes; without an estimate, the minutes of the shortest of its duration
  tags (see settings "What now settings"); otherwise the default task length.
- Fixed tasks: every open top-level task of the shown day with a time that is not proposed,
  whether or not a filter hides it. Each SHALL count as busy from its time for its whole estimate,
  whatever time was spent; without an estimate, for the minutes of its shortest duration tag;
  otherwise for the default task length. Completed and failed tasks, and the proposed time of a blocked or waiting task, SHALL NOT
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

#### Scenario: Length from the estimate
- **GIVEN** today is 2026-12-21, the default task length is 30, and today's open tasks are `- [ ] a 📅 2026-12-21 [estimate::1h30m]`, `- [ ] b #15min 📅 2026-12-21` and `- [ ] c 📅 2026-12-21`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** the proposal is `a` 09:00–10:30, `b` 10:40–10:55 and `c` 11:05–11:35

#### Scenario: Time already spent
- **GIVEN** today is 2026-12-21 and today's open tasks are `- [ ] a 📅 2026-12-21 [estimate::2h] [spent::1h15m]` and `- [ ] b 📅 2026-12-21 [estimate::1h] [spent::1h30m]`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** the proposal is `a` 09:00–09:45 and, with its estimate used up, `b` 09:55–10:00

#### Scenario: Longer than every working period
- **GIVEN** the working hours are `09:00-12:30, 14:00-18:00` and today's open untimed tasks are `a` with `[estimate::5h]` and `b`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** `a` is listed under "Did not fit" and `b` is proposed for 09:00–09:30

#### Scenario: Fixed task with an estimate
- **GIVEN** today's open tasks are `- [ ] Workshop 📅 2026-12-21 ⏰ 09:00 [estimate::2h] [spent::30m]` and `- [ ] a 📅 2026-12-21`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** `a` is proposed for 11:10–11:40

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
half of the day (before 12:00 or from 12:00), each taken as a whole. Moving a block SHALL NOT change its length. Moved blocks SHALL keep their place while the other blocks are placed again around them by the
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

#### Scenario: Moved block keeps its length
- **GIVEN** the working hours are `09:00-12:30, 14:00-18:00` and a preview with `a` 09:00–10:30, from its estimate of 1h30m
- **WHEN** the user chooses "Afternoon" in the menu of the block
- **THEN** the block is shown at 14:00–15:30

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

### Requirement: Planning board layouts

"My day" and "My week" SHALL each be shown in the list layout (the stack of day cards) or the board
layout (the timeline of "Timeline columns"). The header button ("Board" / "List") SHALL switch the
shown board between them. The choice SHALL be saved for each of the two boards on its own,
independently of the layout of "All"; the list layout is the default. The board layout SHALL show
the same days as the list layout, with the same date navigation and day span. The board layout
SHALL show no batch mode, but switching to it SHALL NOT end it (see task-rows "Leaving batch mode").

#### Scenario: Switch My week to the board
- **GIVEN** today is Saturday 2026-12-19
- **WHEN** the user clicks "Board" in "My week"
- **THEN** a timeline with seven columns from Monday 2026-12-14 to Sunday 2026-12-20 is shown, also after a restart
- **AND** the button reads "List"

#### Scenario: Switch back to the list
- **GIVEN** "My week" is shown in the board layout
- **WHEN** the user clicks "List"
- **THEN** the seven day cards are shown again, also after a restart

#### Scenario: List layout by default
- **GIVEN** a new installation
- **THEN** "My day" and "My week" show day cards

#### Scenario: Each board keeps its own layout
- **GIVEN** "All" uses the kanban layout and "My day" the list layout
- **WHEN** the user clicks "Board" in "My week"
- **THEN** "My day" still shows day cards and "All" still shows the kanban layout

#### Scenario: Day span in the board
- **GIVEN** today is 2026-12-19 and "My day" is shown in the board layout with "3 days"
- **THEN** the timeline has the columns 2026-12-19, 2026-12-20 and 2026-12-21
- **WHEN** the user clicks "7 days"
- **THEN** the timeline has seven columns from 2026-12-19 to 2026-12-25

#### Scenario: Navigate in the board
- **GIVEN** today is Saturday 2026-12-19 and "My week" is shown in the board layout
- **WHEN** the user clicks ›
- **THEN** the columns show Monday 2026-12-21 to Sunday 2026-12-27
- **WHEN** the user clicks "This week"
- **THEN** the columns show Monday 2026-12-14 to Sunday 2026-12-20 again

#### Scenario: Batch mode after switching the layout
- **GIVEN** batch mode is on in the list layout of "My day" with a task selected
- **WHEN** the user clicks "Board"
- **THEN** no checkboxes and no batch bar are shown
- **WHEN** the user clicks "List"
- **THEN** batch mode is on with the task selected

### Requirement: Timeline columns

In the board layout the plugin SHALL show one column per day, side by side, under a heading with the
day's label (in "My day" the date with "Today", "Tomorrow" or "In 2 days" where it applies, in "My
week" weekday and date; a heading too wide for its column SHALL break between label or weekday and
date, never within them), the number of the day's open tasks and a `+` button for a new task on that
day. A `⋯` button, shown on hover or focus, and a right-click on the heading SHALL open a menu with "New task"
and "Paste tasks from clipboard" (see task-clipboard "Clipboard controls"). Today's column SHALL be marked. All columns SHALL share one "All day" strip row (see "All-day
strip") and one row per hour from 07:00 to 23:00 with the hour's label on the left (see "Timeline
hours"). Which task is shown on which day SHALL follow "Tasks on a day", without shelved tasks. The
search, the tag and list filters and "Hide completed" SHALL apply to every column; a column without
tasks SHALL stay in place.

#### Scenario: Columns of My week
- **GIVEN** today is Saturday 2026-12-19 and "My week" is shown in the board layout
- **THEN** seven columns are shown, headed by weekday and date from Monday 2026-12-14 to Sunday 2026-12-20, and Saturday's column is marked as today

#### Scenario: Column headings of My day
- **GIVEN** today is 2026-12-19 and "My day" is shown in the board layout with "3 days"
- **THEN** the columns are headed "Today", "Tomorrow" and "In 2 days" with their dates

#### Scenario: Open count and new task
- **GIVEN** 2026-12-16 has two open tasks and one completed task
- **THEN** the heading of 2026-12-16 shows the number 2
- **WHEN** the user clicks `+` in that heading
- **THEN** "New task" opens with the date 2026-12-16

#### Scenario: Hours of the board
- **WHEN** the board layout is shown
- **THEN** it has one row per hour from 07:00 to 23:00 across all columns, each labeled on the left

#### Scenario: Overdue tasks on today
- **GIVEN** today is 2026-12-19 and the open task `a 📅 2026-12-15 ⏰ 10:00`
- **THEN** `a` is shown in the 10:00 row of the column of 2026-12-15 and of the column of 2026-12-19

#### Scenario: Search empties a column
- **GIVEN** 2026-12-16 has only the task `Report` and the user searches for `call`
- **THEN** the column of 2026-12-16 is still shown, without tasks

#### Scenario: Hide completed
- **GIVEN** the completed task `- [x] a 📅 2026-12-16 ⏰ 09:00` and "Hide completed" is on
- **THEN** the column of 2026-12-16 does not show `a`
- **WHEN** the user turns "Hide completed" off
- **THEN** `a` is shown in the 09:00 row, marked as completed

### Requirement: All-day strip

The "All day" strip SHALL show each day's tasks without a time as chips in the day's column, sorted
by the current sort mode (in "Manual" by the day's order). A chip SHALL show a completion circle and
the title, in the color of the task's list. With more than one column, a day SHALL show at most three
chips followed by "+n more" with the number of further tasks; clicking "+n more" SHALL show all chips
of all days, and the strip's label SHALL then offer "Show less". The expanded state SHALL be kept
until the view is reopened. With one column, all chips SHALL be shown.

#### Scenario: Untimed task
- **GIVEN** the task `Taxes 📅 2026-12-18` in the green list `Home`
- **THEN** the "All day" strip shows a green chip with a completion circle and `Taxes` in the column of 2026-12-18

#### Scenario: More than three
- **GIVEN** "My week" in the board layout and five untimed tasks on 2026-12-19
- **THEN** the column of 2026-12-19 shows the first three by the current sort mode and "+2 more"
- **WHEN** the user clicks "+2 more"
- **THEN** all five chips are shown, and every other day shows all of its chips
- **WHEN** the user clicks "Show less"
- **THEN** three chips and "+2 more" are shown again

#### Scenario: One column shows all
- **GIVEN** "My day" in the board layout with "Today only" and five untimed tasks today
- **THEN** all five chips are shown and no "+n more"

#### Scenario: Manual order
- **GIVEN** the sort mode "Manual" and today's untimed tasks `A [order::2]` and `B [order::1]`
- **THEN** today's column shows `B` above `A`

### Requirement: Multi-day bars

An untimed multi-day task SHALL be shown once, as a bar at the top of the "All day" strip that spans
the columns of its days, with a completion circle and its title in the color of its list. A bar
whose range starts before the first column or ends after the last one SHALL show that it continues
on that side. Bars SHALL NOT count toward the three chips of a day. A multi-day task with a time
SHALL be shown in its hour on each of its days instead.

#### Scenario: Bar across three days
- **GIVEN** "My week" shows 2026-12-14 to 2026-12-20 in the board layout and the task `Trip 🛫 2026-12-14 📅 2026-12-16`
- **THEN** one bar `Trip` spans the columns of Monday, Tuesday and Wednesday

#### Scenario: Bar cut off at the edge
- **GIVEN** the same week and the task `Fair 🛫 2026-12-19 📅 2026-12-22`
- **THEN** the bar `Fair` spans Saturday and Sunday and shows that it continues after Sunday

#### Scenario: Bars and the chip limit
- **GIVEN** the bar `Trip` covers 2026-12-14, which also has three untimed tasks
- **THEN** the column of 2026-12-14 shows the bar and three chips, and no "+n more"

#### Scenario: Multi-day task with a time
- **GIVEN** the task `Course 🛫 2026-12-14 📅 2026-12-16 ⏰ 09:00`
- **THEN** `Course` is shown in the 09:00 row of Monday, Tuesday and Wednesday and not as a bar

### Requirement: Timeline hours

A task with a time SHALL be shown as an event in the row of its hour in its day's column, with times
before 07:00 shown at 07:00 and after 23:00 at 23:00. An event SHALL show a completion circle, its
time and its title on one line, in the color of its list, with the full title as tooltip. Several
events in one hour of a day SHALL be stacked, earliest first, and the hour's row SHALL grow for all
columns so that the rows of all days stay aligned.

#### Scenario: Event in its hour
- **GIVEN** the task `Standup 📅 2026-12-15 ⏰ 09:30` in the red list `Work`
- **THEN** the 09:00 row of the column of 2026-12-15 shows a red event with a completion circle, `09:30` and `Standup`

#### Scenario: Early and late tasks
- **GIVEN** tasks on 2026-12-15 at `⏰ 06:30` and `⏰ 23:45`
- **THEN** they are shown in the 07:00 row with the time 06:30 and in the 23:00 row with the time 23:45

#### Scenario: Several events in one hour
- **GIVEN** tasks on 2026-12-19 at `⏰ 09:40` and `⏰ 09:10` and one task on 2026-12-15 at `⏰ 09:00`
- **THEN** the 09:00 row of 2026-12-19 shows 09:10 above 09:40
- **AND** the 10:00 row starts at the same height in every column

#### Scenario: Long title
- **GIVEN** an event whose title does not fit its column
- **THEN** the title is cut off on one line and the tooltip shows the full title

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

### Requirement: Timeline clicks

Clicking the empty part of an hour of a day SHALL open "New task" with that day and hour; clicking
the empty part of a day's "All day" strip SHALL open "New task" with that day and no time. Clicking a
chip, bar or event SHALL open the task in the detail drawer, and its circle SHALL complete or reopen
it. `↑` and `↓` SHALL select the shown tasks day by day, within a day the "All day" strip
first and then the hours.

#### Scenario: Click an empty hour
- **WHEN** the user clicks the empty part of the 15:00 row in the column of 2026-12-17
- **THEN** "New task" opens with the date 2026-12-17 and the time 15:00

#### Scenario: Click the all-day strip
- **WHEN** the user clicks the empty part of the "All day" strip in the column of 2026-12-17
- **THEN** "New task" opens with the date 2026-12-17 and no time

#### Scenario: Open and complete
- **WHEN** the user clicks an event
- **THEN** the task opens in the detail drawer
- **WHEN** the user clicks the circle of an open chip
- **THEN** the task is completed, and clicking the circle again reopens it

### Requirement: Task menu in the timeline

Right-clicking or long-pressing a chip, bar or event SHALL open the task menu, with "Move to shelf"
as on a row of the list layout. On hover or focus a chip, bar or event SHALL show a `⋯` button that
opens the same menu.

#### Scenario: Task menu
- **WHEN** the user right-clicks the chip of `a` in the column of 2026-12-17
- **THEN** the task menu opens and offers "Move to shelf"
- **WHEN** the user hovers the chip
- **THEN** it shows a `⋯` button that opens the same menu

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

### Requirement: Dropping a multi-day task in the timeline

A multi-day task dropped in the timeline SHALL keep its length. Dropped from a day of its range, its
start date and its date SHALL move by the number of days between the two columns. Otherwise (overdue
on today, or from "Shelved tasks") its date SHALL become the drop day and its start date SHALL move
by the same number of days. Its time SHALL change as in "Timeline drops".

#### Scenario: Multi-day task moves as a whole
- **GIVEN** the bar `Trip 🛫 2026-12-14 📅 2026-12-16`
- **WHEN** the user drags it from Tuesday's column to Thursday's "All day" strip
- **THEN** the task reads `🛫 2026-12-16 📅 2026-12-18`

#### Scenario: Drop on its own bar
- **GIVEN** the bar `Trip 🛫 2026-12-14 📅 2026-12-16`
- **WHEN** the user drags it from Monday's column to Tuesday's, where the bar itself lies
- **THEN** Tuesday's "All day" strip is marked, and dropping it there makes the task read `🛫 2026-12-15 📅 2026-12-17`

#### Scenario: Timed multi-day task
- **GIVEN** the task `Course 🛫 2026-12-14 📅 2026-12-16 ⏰ 09:00`
- **WHEN** the user drags its event from Monday's column to the 13:00 row of Tuesday's column
- **THEN** the task reads `🛫 2026-12-15 📅 2026-12-17 ⏰ 13:00`

#### Scenario: Overdue multi-day task
- **GIVEN** today is 2026-12-19 and the open task `Draft 🛫 2026-12-14 📅 2026-12-15` is shown on today's column
- **WHEN** the user drags it from today's column to the "All day" strip of 2026-12-20
- **THEN** the task reads `🛫 2026-12-19 📅 2026-12-20`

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

### Requirement: Timeline in narrow panes

A day's column SHALL be at least 120 pixels wide. When the columns do not all fit the board, the
columns SHALL scroll sideways while the hour labels stay in place on the left, and the day headings
SHALL stay in place at the top while the board scrolls down. This SHALL also apply on phones. On
touch devices nothing SHALL be draggable (see mobile "Touch gestures"); clicks and long-presses work
as in "Timeline clicks" and "Task menu in the timeline".

#### Scenario: Seven days on a phone
- **GIVEN** the view is 400 pixels wide and "My week" is shown in the board layout
- **THEN** fewer than seven columns are visible, each at least 120 pixels wide
- **WHEN** the user scrolls the columns sideways
- **THEN** the other days come into view and the hour labels stay at the left edge

#### Scenario: Headings stay on top
- **WHEN** the user scrolls the board down to 20:00
- **THEN** the day headings are still shown above the columns

#### Scenario: Wide pane
- **GIVEN** the board is 1200 pixels wide and "My week" is shown in the board layout
- **THEN** all seven columns are shown with equal width and nothing scrolls sideways

#### Scenario: Tap on a phone
- **GIVEN** a touch device
- **WHEN** the user taps the empty part of the 15:00 row in the column of 2026-12-17
- **THEN** "New task" opens with the date 2026-12-17 and the time 15:00
