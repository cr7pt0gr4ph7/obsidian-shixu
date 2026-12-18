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

### Requirement: Multi-day progress badge

In a day-based board, a multi-day task SHALL show its range and its position on that day, e.g.
`12/8~12/10 · day 2/3`, followed by its time if set.

#### Scenario: Middle day
- **WHEN** the task above is shown on December 9
- **THEN** its badge reads `12/8~12/10 · day 2/3`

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

### Requirement: Day cards

In "My day", cards after the first SHALL be collapsible. Each card SHALL be a drop target: tasks from
other days are rescheduled to it, tasks of the same day are moved to its end.

#### Scenario: Drop on a later day
- **WHEN** the user drops a task of today on the card of tomorrow
- **THEN** the task is rescheduled to tomorrow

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

### Requirement: My week

"My week" SHALL show the seven days Monday to Sunday of the current week (shifted by ‹ and › by a
week, reset by "This week"), one card per day with weekday, date, a "today" marker, the number of
open tasks and a `+` button, with the same drop behavior as "My day". When opened, it SHALL scroll
today's card into view.

#### Scenario: Week starts on Monday
- **GIVEN** today is Sunday 2026-12-06
- **THEN** "My week" shows Monday 2026-11-30 to Sunday 2026-12-06

### Requirement: My month heatmap

"My month" SHALL show a calendar of the month (weeks starting Monday) where each day is shaded in 5
levels by the number of tasks completed that day (0, 1, 2, 3–4, 5+), with a dot for days with open
tasks, a tooltip with both counts, a legend, the number of tasks completed in the month and the number
of active days (days with a completion). Completed tasks SHALL count on their completion date (or
their date if none). ‹, "This month" and › SHALL change the month; clicking a day SHALL select it.

#### Scenario: Heatmap level
- **WHEN** three tasks were completed on December 3
- **THEN** December 3 is shown at level 3 with the tooltip "2026-12-03: 3 done, 0 open"

### Requirement: My month day stream

Next to the calendar, "My month" SHALL show a scrolling stream of day cards: every day of the month
that has tasks, plus the selected day and the days before and after it. Completed tasks SHALL be
listed on their completion date, open multi-day tasks on every day they cover, other tasks on their
date (or start date). Each card SHALL show "n done · m open", "n open" or "Free", and a `+` button.

#### Scenario: Free day
- **WHEN** the selected day has no tasks
- **THEN** its card is shown with "Free"

### Requirement: My month selection

Selecting a day SHALL scroll its card to the middle of the stream without scrolling the calendar.
"Completed only" SHALL limit the stream to completed tasks, without failed ones (see main-view
"Completed only in My month").

#### Scenario: Select a day
- **WHEN** the user clicks December 20 in the calendar
- **THEN** the stream scrolls to the card of December 20

### Requirement: Month reports and drops

Days in the calendar and day cards in the stream SHALL accept dropped tasks, which are rescheduled to
that day. The header's "Report" button SHALL copy the shown month's report (see
statistics-and-reports).

#### Scenario: Drop on a calendar day
- **WHEN** the user drops a task on December 20 in the calendar
- **THEN** the task's date becomes 2026-12-20 and a notice confirms it

### Requirement: Schedule timeline

"Schedule" SHALL show one day (today, shifted by ‹ and ›, reset by "Today") with an "All day / no
time" area for the day's tasks without a time and an hourly timeline from 07:00 to 23:00. Timed tasks
SHALL be placed in their hour, with times before 07:00 shown at 07:00 and after 23:00 at 23:00, sorted
by time. Each event SHALL show a completion circle, its time and title, in its list's color.

#### Scenario: Untimed task
- **WHEN** a task today has no time
- **THEN** it is listed under "All day / no time"

#### Scenario: Early task
- **WHEN** a task today has `⏰ 06:30`
- **THEN** it is shown in the 07:00 row with the time 06:30

### Requirement: Current time in the schedule

On today, the current hour SHALL be highlighted with a line at the current minute, and the view SHALL scroll to
it when opened.

#### Scenario: Current hour
- **GIVEN** it is 14:30 and "Schedule" shows today
- **WHEN** the user opens "Schedule"
- **THEN** the 14:00 row is highlighted with a line halfway down and scrolled into view

### Requirement: Schedule interactions

Clicking an empty hour slot SHALL open "New task" with that day and hour. Dropping a task on an hour
slot SHALL set its date to the shown day and its time to the full hour, with a notice. Clicking an
event SHALL open it in the detail drawer and its circle SHALL complete or reopen it.

#### Scenario: Drag to schedule
- **WHEN** the user drops an untimed task on the 14:00 slot
- **THEN** the task gets the shown date and `⏰ 14:00`
