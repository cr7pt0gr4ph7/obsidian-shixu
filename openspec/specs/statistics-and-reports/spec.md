# statistics-and-reports Specification

## Purpose

Defines the "Statistics" section (KPIs, trend chart, quadrant distribution, progress per list and
this week's log) and the Markdown daily, weekly and monthly reports copied to the clipboard. All
figures count top-level tasks only.

## Requirements

### Requirement: Statistics header

"Statistics" SHALL show today's date and weekday, the average number of tasks completed per day over
the last 30 days and the total number of completed tasks, with the buttons "Copy daily report" and
"Copy weekly report".

#### Scenario: Copy the weekly report
- **WHEN** the user clicks "Copy weekly report"
- **THEN** the weekly report is in the clipboard and a notice confirms it

### Requirement: KPI cards

"Statistics" SHALL show a card with the tasks completed today, the completion rate of today's tasks
(completed today / (completed today + open tasks dated today or earlier)) and the number still open,
and a card with the tasks completed this week (Monday to today), compared with last week, or with
the last 30 days' total and daily average when last week had none.

#### Scenario: Completion rate
- **GIVEN** 1 task completed today and 3 open tasks dated today or earlier
- **THEN** the first card shows 1 and a rate of 25%

### Requirement: Streak and open tasks cards

"Statistics" SHALL also show a card with the streak of consecutive days with at least one completion,
counted back from today (or from yesterday when nothing is completed yet today), and a card with the
number of open tasks and the number of them postponed or overdue.

#### Scenario: Streak continues before today's first completion
- **GIVEN** tasks were completed on each of the last 4 days but none yet today
- **THEN** the streak card shows 4 days

### Requirement: Trend chart

A bar chart SHALL show the number of tasks completed on each of the last 14 or 30 days (switchable;
14 by default, kept for the session), with today highlighted, a tooltip per day, and counts above the
bars (in the 30-day view only for the tallest bars).

#### Scenario: Switch to 30 days
- **WHEN** the user clicks "30d"
- **THEN** the chart shows 30 bars

### Requirement: Quadrant distribution and list progress

A card SHALL show the open tasks per quadrant as a stacked bar and as counts with percentages. A card
SHALL list each list with its icon, a progress bar (tasks completed in the last 30 days / (those +
open tasks), or 100% if the list only has older completed tasks) and "open / done in 30 days / done
in total" counts.

#### Scenario: List progress
- **GIVEN** a list with 3 open tasks and 1 task completed in the last 30 days
- **THEN** its progress bar is at 25%

### Requirement: This week's log

A card SHALL list the tasks completed this week grouped by day, newest day first, with a check mark
in the list's color; with none it SHALL show an empty message.

#### Scenario: Empty week
- **GIVEN** nothing was completed since Monday
- **THEN** the log card says that nothing was completed this week

### Requirement: Daily report

The daily report SHALL be Markdown headed `## Daily report · <date> <weekday>` with a summary line,
the tasks completed today (`- [x] [<list>] <title>`), the open tasks dated today or earlier
(`- [ ] [<list>] <title>`, marked "(important)" or "(important & urgent)"), and tomorrow's open tasks
with their times, each with a placeholder line when empty. It SHALL be copied by the command "Copy
daily report", the "Report" button of "My day", the mobile menu of "My day" and "Statistics".

#### Scenario: Copy from My day
- **WHEN** the user clicks "Report" in "My day"
- **THEN** the daily report is copied and a notice confirms it

### Requirement: Weekly report

The weekly report SHALL be Markdown headed `## Weekly report · <monday> ~ <sunday>` with a summary,
the tasks completed this week grouped by list with their completion dates, and the open tasks dated
in the next week (`- [ ] [<list>] <title> (<date>)`).

#### Scenario: Next week's plan
- **GIVEN** an open task dated next Tuesday
- **THEN** it is listed under next week's plan in the weekly report

### Requirement: Monthly report

The monthly report of a month SHALL be Markdown headed `## Monthly report · <month>` with the number
of tasks completed in the month and of active days, and the completed tasks grouped by list, sorted by
completion date (`  - [x] <title> (<date>)`). It SHALL be copied from "My month" for the shown month.

#### Scenario: Report of a past month
- **GIVEN** "My month" shows November 2026
- **WHEN** the user clicks "Report"
- **THEN** the report for November 2026 is copied

### Requirement: Clipboard failure

If writing to the clipboard fails, the plugin SHALL show a notice that the report was generated
instead of claiming it was copied.

#### Scenario: Clipboard unavailable
- **WHEN** the clipboard cannot be written
- **THEN** no "copied" notice is shown
