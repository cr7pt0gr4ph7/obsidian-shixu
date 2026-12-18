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

#### Scenario: Header figures
- **GIVEN** the interface is English, today is Friday 2026-12-18, 45 tasks were completed in the last 30 days and 200 in total
- **WHEN** "Statistics" is shown
- **THEN** the header reads "2026-12-18 Fri · 1.5 per day (last 30 days) · 200 done in total"

#### Scenario: Copy the daily report from Statistics
- **WHEN** the user clicks "Copy daily report" in "Statistics"
- **THEN** the daily report is in the clipboard and the notice "Daily report copied to clipboard" is shown

### Requirement: KPI cards

"Statistics" SHALL show a card with the tasks completed today, the completion rate of today's tasks
(completed today / (completed today + open tasks dated today or earlier)) and the number still open,
and a card with the tasks completed this week (Monday to today), compared with last week, or with
the last 30 days' total and daily average when last week had none.

#### Scenario: Completion rate
- **GIVEN** 1 task completed today and 3 open tasks dated today or earlier
- **THEN** the first card shows 1 and a rate of 25%

#### Scenario: Still open
- **GIVEN** 1 task completed today and 3 open tasks dated today or earlier
- **THEN** the first card reads "25% done · 3 left"

#### Scenario: Compared with last week
- **GIVEN** today is Friday 2026-12-18, 6 tasks were completed since Monday 2026-12-14, 4 last week and 20 in the last 30 days
- **THEN** the second card shows 6 and "+2 vs last week · 20 in 30 days"

#### Scenario: Same as last week
- **GIVEN** 4 tasks were completed this week and 4 last week, and 20 in the last 30 days
- **THEN** the second card reads "Same as last week · 20 in 30 days"

#### Scenario: Nothing last week
- **GIVEN** 3 tasks were completed this week, none last week and 15 in the last 30 days
- **THEN** the second card shows 3 and "15 done in 30 days · 0.5 per day"

### Requirement: Streak and open tasks cards

"Statistics" SHALL also show a card with the streak of consecutive days with at least one completion,
counted back from today (or from yesterday when nothing is completed yet today), and a card with the
number of open tasks and the number of them postponed or overdue.

#### Scenario: Streak continues before today's first completion
- **GIVEN** tasks were completed on each of the last 4 days but none yet today
- **THEN** the streak card shows 4 days

#### Scenario: Streak including today
- **GIVEN** tasks were completed today and on each of the 2 days before, but not 3 days ago
- **THEN** the streak card shows 3 days

#### Scenario: No streak
- **GIVEN** nothing was completed today or yesterday
- **THEN** the streak card shows 0 days and "Complete a task today to start one"

#### Scenario: Open tasks card
- **GIVEN** 10 open top-level tasks, of which 2 were postponed and 1 is overdue
- **THEN** the open tasks card shows 10 and "3 postponed"

#### Scenario: No backlog
- **GIVEN** no open task is postponed or overdue
- **THEN** the open tasks card reads "On schedule, no backlog"

### Requirement: Trend chart

A bar chart SHALL show the number of tasks completed on each of the last 14 or 30 days (switchable;
14 by default, kept for the session), with today highlighted, a tooltip per day, and counts above the
bars (in the 30-day view only for the tallest bars).

#### Scenario: Switch to 30 days
- **WHEN** the user clicks "30d"
- **THEN** the chart shows 30 bars

#### Scenario: 14 days by default
- **WHEN** "Statistics" is shown for the first time after opening the view
- **THEN** the chart "Completed in the last 14 days" shows 14 bars, the last one, today, highlighted

#### Scenario: Tooltip and counts
- **GIVEN** 2 tasks were completed on 2026-12-16
- **THEN** the bar of 2026-12-16 has the tooltip "2026-12-16: 2 done" and shows 2 above it

#### Scenario: Counts in the 30-day view
- **GIVEN** the 30-day view, a day with 10 completions and a day with 2
- **THEN** 10 is shown above its bar and 2 is not

#### Scenario: Choice kept for the session
- **GIVEN** the user clicked "30d"
- **WHEN** the user switches to "All" and back to "Statistics"
- **THEN** the chart still shows 30 bars
- **WHEN** the user closes and reopens the Shixu view
- **THEN** the chart shows 14 bars

### Requirement: Quadrant distribution and list progress

A card SHALL show the open tasks per quadrant as a stacked bar and as counts with percentages. A card
SHALL list each list with its icon, a progress bar (tasks completed in the last 30 days / (those +
open tasks), or 100% if the list only has older completed tasks) and "open / done in 30 days / done
in total" counts.

#### Scenario: List progress
- **GIVEN** a list with 3 open tasks and 1 task completed in the last 30 days
- **THEN** its progress bar is at 25%

#### Scenario: Quadrant distribution
- **GIVEN** 4 open tasks: 1 important and urgent, 1 important, and 2 neither
- **THEN** the card "Open tasks by quadrant" shows a stacked bar and the counts "1 (25%)", "1 (25%)", "0 (0%)" and "2 (50%)"

#### Scenario: List row
- **GIVEN** a list `Work` with 3 open tasks, 1 task completed in the last 30 days and 5 completed in total
- **THEN** its row shows the icon of `Work`, a bar at 25% and "3 open · 1 done in 30 days · 5 total"

#### Scenario: Only older completed tasks
- **GIVEN** a list whose tasks were all completed more than 30 days ago
- **THEN** its progress bar is at 100%

### Requirement: This week's log

A card SHALL list the tasks completed this week grouped by day, newest day first, with a check mark
in the list's color; with none it SHALL show an empty message.

#### Scenario: Empty week
- **GIVEN** nothing was completed since Monday
- **THEN** the log card says that nothing was completed this week

#### Scenario: Grouped by day
- **GIVEN** today is Friday 2026-12-18, a task of the red list `Work` was completed on 2026-12-15 and two tasks on 2026-12-17
- **THEN** the log lists 12-17 with its two tasks first, then 12-15 with its task, each with a check mark in its list's color, the one of `Work` in red

### Requirement: Daily report

The daily report SHALL be Markdown headed `## Daily report · <date> <weekday>` with a summary line,
the tasks completed today (`- [x] [<list>] <title>`), the open tasks dated today or earlier
(`- [ ] [<list>] <title>`, marked "(important)" or "(important & urgent)"), and tomorrow's open tasks
with their times, each with a placeholder line when empty. It SHALL be copied by the command "Copy
daily report", the "Report" button of "My day", the mobile menu of "My day" and "Statistics".

#### Scenario: Copy from My day
- **WHEN** the user clicks "Report" in "My day"
- **THEN** the daily report is copied and a notice confirms it

#### Scenario: Report contents
- **GIVEN** the interface is English, today is Friday 2026-12-18, `Pay rent` in `Home` was completed today, `Call bank` in `Work` is open, important and urgent, and dated 2026-12-17, and `Standup ⏰ 09:30` in `Work` is dated tomorrow
- **THEN** the daily report reads
  ```
  ## Daily report · 2026-12-18 Fri

  - **Done today**: 1 | **To follow up**: 1

  ### ✅ Done today
  - [x] [Home] Pay rent

  ### 🔄 To follow up / in progress
  - [ ] [Work] Call bank (important & urgent)

  ### 📅 Tomorrow's plan (2026-12-19)
  - [ ] [Work] Standup 09:30
  ```

#### Scenario: Empty report
- **GIVEN** the interface is English, nothing was completed today and no open task is dated today, earlier or tomorrow
- **THEN** the sections of the daily report contain `- (none)`, `- (today's plan is all cleared)` and `- (nothing scheduled)`

#### Scenario: Copy by command
- **WHEN** the user runs "Copy daily report"
- **THEN** the daily report is copied to the clipboard

#### Scenario: Copy from the mobile menu
- **WHEN** the user chooses "Copy daily report" in the `⋯` menu of "My day" on a phone
- **THEN** the daily report is copied to the clipboard

### Requirement: Weekly report

The weekly report SHALL be Markdown headed `## Weekly report · <monday> ~ <sunday>` with a summary,
the tasks completed this week grouped by list with their completion dates, and the open tasks dated
in the next week (`- [ ] [<list>] <title> (<date>)`).

#### Scenario: Next week's plan
- **GIVEN** an open task dated next Tuesday
- **THEN** it is listed under next week's plan in the weekly report

#### Scenario: Report contents
- **GIVEN** the interface is English, today is Friday 2026-12-18, `Review` in `Work` was completed on 2026-12-15 and `Plan Q1` in `Work` is open and dated 2026-12-22
- **THEN** the weekly report reads
  ```
  ## Weekly report · 2026-12-14 ~ 2026-12-20

  - **Done this week**: 1 | **Scheduled next week**: 1

  ### ✅ Done this week
  - **Work** (1)
    - [x] Review (2026-12-15)

  ### 📅 Next week's plan
  - [ ] [Work] Plan Q1 (2026-12-22)
  ```

#### Scenario: Not in next week
- **GIVEN** today is Friday 2026-12-18 and open tasks dated 2026-12-19 and 2026-12-28
- **THEN** neither is listed under next week's plan

### Requirement: Monthly report

The monthly report of a month SHALL be Markdown headed `## Monthly report · <month>` with the number
of tasks completed in the month and of active days, and the completed tasks grouped by list, sorted by
completion date, oldest first (`  - [x] <title> (<date>)`). It SHALL be copied from "My month" for the shown month.

#### Scenario: Report of a past month
- **GIVEN** "My month" shows November 2026
- **WHEN** the user clicks "Report"
- **THEN** the report for November 2026 is copied

#### Scenario: Report contents
- **GIVEN** the interface is English, `B` in `Work` was completed on 2026-11-20, `A` in `Work` on 2026-11-03 and `C` in `Home` on 2026-11-20
- **WHEN** the report for November 2026 is generated
- **THEN** it is headed `## Monthly report · Nov 2026`, has the line `- **Done this month**: 3 | **Active days**: 2` and lists `- **Work** (2)` with `  - [x] A (2026-11-03)` before `  - [x] B (2026-11-20)`, and `- **Home** (1)` with `  - [x] C (2026-11-20)`

#### Scenario: Nothing completed in the month
- **GIVEN** the interface is English and nothing was completed in November 2026
- **THEN** the report for November 2026 lists `- (nothing completed this month)`

### Requirement: Clipboard failure

If writing to the clipboard fails, the plugin SHALL show a notice that the report was generated
instead of claiming it was copied.

#### Scenario: Clipboard unavailable
- **WHEN** the clipboard cannot be written
- **THEN** no "copied" notice is shown

#### Scenario: Generated notice
- **GIVEN** the clipboard cannot be written
- **WHEN** the user clicks "Copy weekly report"
- **THEN** the notice "Weekly report generated" is shown
