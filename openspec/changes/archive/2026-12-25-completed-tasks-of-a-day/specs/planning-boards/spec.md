## ADDED Requirements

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

## MODIFIED Requirements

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
