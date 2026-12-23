## ADDED Requirements

### Requirement: Statistics period

Below the KPI cards and the quadrant card, "Statistics" SHALL show a period bar with the choices
"Week", "Month", "Quarter", "Year" and "Custom", the label of the shown period, the buttons ‹ and ›
for the period before and after, and a button "This week", "This month", "This quarter" or "This
year" for the period that contains today. Weeks SHALL run from Monday to Sunday and quarters SHALL be
calendar quarters. The label SHALL be `<monday> ~ <sunday>` for a week, the month and year for a
month, `Q<n> <year>` for a quarter and the year for a year. › SHALL be disabled while the period that
contains today is shown. Choosing another kind of period SHALL show the period of that kind that
contains today if the shown period contains today, otherwise the one that contains the first day of
the shown period. "Custom" SHALL show the date fields "From" and "To" instead of ‹, › and the label,
filled with the first and last day of the period shown before; if "From" is later than "To", the
plugin SHALL use them the other way round. The period SHALL apply to the period summary, the chart,
the "Completed by" card and the completed log, and SHALL NOT change the KPI cards, the quadrant card
or the header figures. "Statistics" SHALL show the current month when it is first shown after the
view opens, and SHALL keep the chosen period until the view is closed.

#### Scenario: Current month by default
- **GIVEN** the interface is English and today is Friday 2026-12-18
- **WHEN** "Statistics" is shown for the first time after opening the view
- **THEN** "Month" is selected, the label reads "Dec 2026" and › is disabled

#### Scenario: Previous month
- **GIVEN** today is 2026-12-18 and the period "Dec 2026" is shown
- **WHEN** the user clicks ‹
- **THEN** the label reads "Nov 2026", › is enabled and the chart shows the 30 days of November
- **WHEN** the user clicks "This month"
- **THEN** the label reads "Dec 2026"

#### Scenario: Period labels
- **GIVEN** the interface is English and today is Friday 2026-12-18
- **THEN** choosing "Week" shows the label "2026-12-14 ~ 2026-12-20", "Quarter" shows "Q4 2026" and "Year" shows "2026"

#### Scenario: Another kind of period from a past period
- **GIVEN** today is 2026-12-18 and the year 2025 is shown
- **WHEN** the user chooses "Month"
- **THEN** the label reads "Jan 2025"

#### Scenario: Custom range
- **GIVEN** the period "Nov 2026" is shown
- **WHEN** the user chooses "Custom"
- **THEN** "From" holds 2026-11-01 and "To" holds 2026-11-30, and ‹ and › are not shown
- **WHEN** the user sets "From" to 2026-11-10 and "To" to 2026-11-05
- **THEN** the period runs from 2026-11-05 to 2026-11-10

#### Scenario: KPI cards do not follow the period
- **GIVEN** today is 2026-12-18 and 2 tasks were completed today
- **WHEN** the user shows the period "Nov 2026"
- **THEN** the card "Done today" still shows 2

#### Scenario: Period kept for the session
- **GIVEN** the user chose "Quarter" and clicked ‹
- **WHEN** the user switches to "All" and back to "Statistics"
- **THEN** the previous quarter is still shown
- **WHEN** the user closes and reopens the Quiet Tasks view
- **THEN** the current month is shown

### Requirement: Period summary

Above the chart, "Statistics" SHALL show the number of tasks completed in the shown period and its
difference to the period before: the whole period before for a period that has ended, the same
number of days from the start of the period before (at most that whole period) for a period that
contains today, and the same number of days directly before for a custom range. The comparison SHALL
be left out when no task was completed before the first day of the shown period.

#### Scenario: Past period
- **GIVEN** the interface is English, 40 tasks were completed in November 2026 and 32 in October 2026
- **WHEN** the period "Nov 2026" is shown
- **THEN** the summary reads "40 done · +8 vs previous month"

#### Scenario: Running period
- **GIVEN** the interface is English, today is 2026-12-18, 20 tasks were completed from December 1 to 18, 23 from November 1 to 18 and 40 in all of November
- **WHEN** the period "Dec 2026" is shown
- **THEN** the summary reads "20 done · -3 vs the same days of the previous month"

#### Scenario: Same count
- **GIVEN** the interface is English, 12 tasks were completed in the week from 2026-11-30 and 12 in the week before
- **WHEN** that week is shown on 2026-12-18
- **THEN** the summary reads "12 done · same as previous week"

#### Scenario: Custom range
- **GIVEN** the interface is English, the custom range 2026-11-05 to 2026-11-10 with 9 completed tasks, and 5 tasks completed from 2026-10-30 to 2026-11-04
- **THEN** the summary reads "9 done · +4 vs the 6 days before"

#### Scenario: Nothing before the period
- **GIVEN** the first task of the vault was completed on 2026-11-03
- **WHEN** the period "Nov 2026" with 40 completed tasks is shown
- **THEN** the summary reads "40 done" without a comparison

### Requirement: Previous period in the chart

The period bar SHALL have a toggle "Show previous period", off by default and kept until the view is
closed. While it is on and a week, month or quarter that contains today is shown, the chart SHALL end
with today's bar, show as many bars as the whole period has, and show the bars before the first day
of the period grayed out. For every other period the toggle SHALL be disabled.

#### Scenario: Young month filled up
- **GIVEN** today is 2026-12-03 and the period "Dec 2026" is shown
- **WHEN** the user turns "Show previous period" on
- **THEN** the chart shows 31 bars from 2026-11-03 to 2026-12-03, those of November grayed out and the last one, today, highlighted

#### Scenario: Off by default
- **GIVEN** today is 2026-12-03
- **WHEN** "Statistics" is shown for the first time after opening the view
- **THEN** the chart shows the bars of December 1 to 3 followed by 28 empty slots

#### Scenario: Disabled for a past period
- **GIVEN** today is 2026-12-03
- **WHEN** the period "Nov 2026" is shown
- **THEN** "Show previous period" is disabled and the chart shows the 30 days of November

### Requirement: Year heatmap

For a year, the chart SHALL be a heatmap of the year's days, each shaded in the 5 levels of the "My
month" heatmap by the number of tasks completed that day (0, 1, 2, 3–4, 5+), with today outlined,
days after today drawn as empty outlines, a tooltip per day, a legend from "Less" to "More" and the
number of active days (days with a completion) next to the period summary. A switch "Months" /
"Weeks" SHALL choose the layout, "Months" by default on every screen width and kept until the view
is closed. "Months" SHALL show one row per month with a cell for each of its days and the day numbers
above the columns. "Weeks" SHALL show one column per week (Monday to Sunday from top to bottom) with
the months named above; where the card is narrower than the 53 columns, the heatmap SHALL scroll
sideways inside the card, starting at the column of today, or at December for a past year. Clicking
or tapping a day SHALL show its tooltip text in a line under the heatmap.

#### Scenario: Months layout by default
- **GIVEN** the view is 360 pixels wide
- **WHEN** the user chooses "Year"
- **THEN** the heatmap shows 12 rows, January with 31 cells and February 2026 with 28, and nothing scrolls sideways

#### Scenario: Levels and tooltip
- **GIVEN** in 2026 one task was completed on March 1, two on March 2, four on March 4 and six on March 5
- **THEN** March 1, 2, 4 and 5 are shown at levels 1, 2, 3 and 4, March 3 at level 0, and March 4 has the tooltip "2026-03-04: 4 done"

#### Scenario: Today and later days
- **GIVEN** today is 2026-12-18 and the year 2026 is shown
- **THEN** the cell of December 18 is outlined and the cells of December 19 to 31 are empty outlines

#### Scenario: Weeks layout
- **WHEN** the user clicks "Weeks"
- **THEN** the heatmap shows one column per week with Monday at the top
- **WHEN** the user switches to "All" and back to "Statistics"
- **THEN** the "Weeks" layout is still shown

#### Scenario: Weeks layout on a phone
- **GIVEN** the view is 360 pixels wide, today is 2026-12-18 and the "Weeks" layout is chosen
- **THEN** the heatmap scrolls sideways inside its card, the column of December 18 is visible and the board itself does not scroll sideways

#### Scenario: Tap a day
- **GIVEN** 3 tasks were completed on 2026-03-14
- **WHEN** the user taps the cell of March 14
- **THEN** the line under the heatmap reads "2026-03-14: 3 done"

#### Scenario: Active days
- **GIVEN** the interface is English and in 2026 three tasks were completed on March 3 and one on March 10
- **WHEN** the year 2026 is shown
- **THEN** the summary reads "4 done" and "2 active days"

### Requirement: Completed by tags and weekdays

The "Completed by" card SHALL have the tabs "Lists" (shown first; see "Quadrant distribution and
list progress"), "Tags" and "Weekdays", the chosen tab kept until the view is closed. "Tags" SHALL
show the 8 tags with the most tasks completed in the shown period, most first and by name on a tie,
each with a bar relative to the highest count and its count; a task SHALL count for each of its
tags, including a tag that only one of its subtasks has, and a nested tag SHALL count as it is
written. If more tags have completed tasks, a line SHALL give their number. "Weekdays" SHALL show a
bar and a count for each weekday from Monday to Sunday with the tasks completed on that weekday in
the period. With no completed task in the period, both tabs SHALL show an empty message instead.

#### Scenario: Top tags
- **GIVEN** in December 2026 the completed tasks `a #x #y`, `b #x` and `c` with the completed subtask `c1 #y`
- **WHEN** the tab "Tags" is shown for "Dec 2026"
- **THEN** it lists `#x` with 2 and `#y` with 2, `#x` first, both with a full bar

#### Scenario: More than 8 tags
- **GIVEN** the interface is English and completed tasks with 11 different tags in the shown period
- **THEN** "Tags" lists 8 tags, followed by "and 3 more tags"

#### Scenario: Nested tag
- **GIVEN** the completed task `a #work/client` in the shown period
- **THEN** "Tags" lists `#work/client` with 1 and no row `#work`

#### Scenario: Weekdays
- **GIVEN** in the week from Monday 2026-12-14 three tasks were completed on Monday and one on Thursday
- **WHEN** the tab "Weekdays" is shown for that week
- **THEN** Monday shows 3 with a full bar, Thursday 1 with a bar a third as long, and the other days 0

#### Scenario: Nothing completed
- **GIVEN** the interface is English and nothing was completed in the shown period
- **THEN** "Tags" and "Weekdays" read "Nothing completed in this period"

#### Scenario: Tab kept for the session
- **GIVEN** the user chose the tab "Weekdays"
- **WHEN** the user switches to "All" and back to "Statistics"
- **THEN** "Weekdays" is still shown

### Requirement: Repeating tasks in the breakdowns

The "Completed by" card SHALL have a switch "Include repeating tasks", on by default and kept until
the view is closed. While it is off, completed tasks that have a repeat rule SHALL be left out of the
tasks completed in the period on the three tabs. Every other figure of "Statistics" and every report
SHALL always count them.

#### Scenario: Leave out a daily habit
- **GIVEN** in the shown period the task `Water plants #home 🔁 every day` was completed on 20 days and the task `Fix tap #home` once
- **THEN** "Tags" shows `#home` with 21
- **WHEN** the user turns "Include repeating tasks" off
- **THEN** "Tags" shows `#home` with 1, and the period summary still counts 21

#### Scenario: Lists tab
- **GIVEN** the list `Home` with 3 open tasks, and in the shown period 20 completed copies of a repeating task and 1 other completed task
- **WHEN** "Include repeating tasks" is off
- **THEN** the row of `Home` counts 1 done in the period and its bar is at 25%

### Requirement: Completion day

Every figure of "Statistics" and every report that counts completed tasks by day SHALL count a
completed task on its completion date, or on its date if it has no completion date. A completed task
with neither SHALL only count in totals that are not tied to a day. Failed tasks SHALL NOT count as
completed.

#### Scenario: Completed without a completion date
- **GIVEN** today is Friday 2026-12-18 and the task `- [x] a 📅 2026-12-16` without a completion date
- **THEN** the card "Done this week" counts it, the chart shows it on December 16, and the weekly report lists it as `- [x] a (2026-12-16)`

#### Scenario: Completion date wins
- **GIVEN** the task `- [x] a 📅 2026-12-01 ✅ 2026-12-04`
- **THEN** it counts on December 4 only

#### Scenario: Streak
- **GIVEN** today is 2026-12-18, a task completed with `✅ 2026-12-18`, the task `- [x] b 📅 2026-12-17` and nothing on December 16
- **THEN** the streak card shows 2 days

#### Scenario: Neither date
- **GIVEN** the task `- [x] a`
- **THEN** it counts in "done in total" in the header and in the total of its list, but in no chart, period or report

#### Scenario: Failed task
- **GIVEN** the task `- [-] a ❌ 2026-12-16`
- **THEN** the chart does not count it on December 16

### Requirement: Year in review

While a year is shown, the period bar SHALL offer "Copy year in review", which copies a Markdown
summary of that year: the heading `## Year in review · <year>`; the number of completed tasks,
active days and failed tasks (counted on their failure date); the longest streak of consecutive days
with a completion, with its first and last day; the day and the month with the most completed tasks
(the earliest on a tie); and the completed tasks per month (all months up to the last one that has
begun), per list (lists with completed tasks, most first), for the 10 most used tags (counted as on
the "Tags" tab) and per weekday. It SHALL list no single tasks and SHALL always count repeating
tasks. A notice SHALL confirm the copy.

#### Scenario: Report contents
- **GIVEN** the interface is English, today is 2026-12-18, and in 2025 these tasks were completed: `A #x` in `Work` on Monday 2025-03-03, `B #x` and `C` in `Work` on Tuesday 2025-03-04, `D` in `Home` on Friday 2025-11-07; and `E` in `Home` failed on 2025-05-02
- **WHEN** the user shows the year 2025 and clicks "Copy year in review"
- **THEN** the clipboard holds
  ```
  ## Year in review · 2025

  - **Done**: 4 | **Active days**: 3 | **Failed**: 1
  - **Longest streak**: 2 days (2025-03-03 ~ 2025-03-04)
  - **Best day**: 2025-03-04 (2 done)
  - **Busiest month**: Mar 2025 (3 done)

  ### 📅 By month
  - Jan 2025: 0
  - Feb 2025: 0
  - Mar 2025: 3
  - Apr 2025: 0
  - May 2025: 0
  - Jun 2025: 0
  - Jul 2025: 0
  - Aug 2025: 0
  - Sep 2025: 0
  - Oct 2025: 0
  - Nov 2025: 1
  - Dec 2025: 0

  ### 📋 By list
  - **Work**: 3
  - **Home**: 1

  ### 🏷️ Top tags
  - #x: 2

  ### 📆 By weekday
  - Mon: 1
  - Tue: 2
  - Wed: 0
  - Thu: 0
  - Fri: 1
  - Sat: 0
  - Sun: 0
  ```
- **AND** the notice "Year in review copied to clipboard" is shown

#### Scenario: Running year
- **GIVEN** today is 2026-03-10
- **WHEN** the year in review of 2026 is generated
- **THEN** "By month" lists January, February and March 2026 only

#### Scenario: Nothing completed
- **GIVEN** the interface is English and nothing was completed or failed in 2024
- **WHEN** the year in review of 2024 is generated
- **THEN** it has the heading `## Year in review · 2024`, the line `- **Done**: 0 | **Active days**: 0 | **Failed**: 0` and the line `- (nothing completed this year)`, and no further sections

#### Scenario: No tags
- **GIVEN** the interface is English and no task completed in the year has a tag
- **THEN** the section "Top tags" contains `- (no tags)`

#### Scenario: Only offered for a year
- **WHEN** the period "Dec 2026" is shown
- **THEN** the period bar shows no "Copy year in review"

#### Scenario: Clipboard unavailable
- **GIVEN** the clipboard cannot be written
- **WHEN** the user clicks "Copy year in review"
- **THEN** the notice "Year in review generated" is shown

## MODIFIED Requirements

### Requirement: Trend chart

A bar chart SHALL show the number of tasks completed in the shown period: one bar per day for a week
(labeled with the weekday) and for a month (labeled with the day of the month on the 1st, every
fifth day and the last day); one bar per week for a quarter, with weeks from Monday to Sunday cut at
the ends of the quarter and labeled with their first day; and for a custom range one bar per day up
to 31 days, one per week up to 182 days and one per month beyond that. For a year the chart SHALL be
the year heatmap. The bar of today, or of the week or month that contains today, SHALL be
highlighted; days after today SHALL be empty slots without a bar. Each bar SHALL have a tooltip
(`<date>: <n> done` for a day, `<first day> ~ <last day>: <n> done` for a week, `<month>: <n> done`
for a month), and clicking or tapping a bar SHALL show that text in a line under the chart. Counts
SHALL be shown above the bars, with more than 14 bars only above the bars that reach at least 60% of
the tallest.

#### Scenario: Month
- **GIVEN** today is Friday 2026-12-18
- **WHEN** the period "Dec 2026" is shown
- **THEN** the chart shows 18 bars for December 1 to 18, the last one highlighted, and 13 empty slots, with the labels 1, 5, 10, 15, 20, 25, 30 and 31

#### Scenario: Week
- **GIVEN** the interface is English and today is Friday 2026-12-18
- **WHEN** the user chooses "Week"
- **THEN** the chart shows the bars "Mon" to "Fri", Friday highlighted, and empty slots for "Sat" and "Sun"

#### Scenario: Quarter
- **WHEN** the period "Q3 2026" is shown
- **THEN** the chart shows 14 bars, the first for Wednesday 2026-07-01 to Sunday 2026-07-05 and the last for Monday 2026-09-28 to Wednesday 2026-09-30

#### Scenario: Custom range
- **WHEN** the custom range 2026-11-05 to 2026-11-10 is shown
- **THEN** the chart shows 6 daily bars
- **WHEN** the custom range 2026-01-01 to 2026-03-31 is shown
- **THEN** the chart shows weekly bars
- **WHEN** the custom range 2025-01-01 to 2026-11-30 is shown
- **THEN** the chart shows 23 monthly bars

#### Scenario: Tooltip and counts
- **GIVEN** 2 tasks were completed on 2026-12-16 and the week from 2026-12-14 is shown
- **THEN** the bar of 2026-12-16 has the tooltip "2026-12-16: 2 done" and shows 2 above it

#### Scenario: Tooltip of a week
- **GIVEN** the period "Q4 2026" is shown and 12 tasks were completed from 2026-10-05 to 2026-10-11
- **THEN** the bar of that week has the tooltip "2026-10-05 ~ 2026-10-11: 12 done"

#### Scenario: Counts with many bars
- **GIVEN** the period "Nov 2026", a day with 10 completions and a day with 2
- **THEN** 10 is shown above its bar and 2 is not

#### Scenario: Tap a bar
- **GIVEN** 2 tasks were completed on 2026-12-16 and the week from 2026-12-14 is shown
- **WHEN** the user taps the bar of 2026-12-16
- **THEN** the line under the chart reads "2026-12-16: 2 done"

### Requirement: Quadrant distribution and list progress

A card SHALL show the open tasks per quadrant as a stacked bar and as counts with percentages. The
tab "Lists" of the "Completed by" card SHALL list each list with its icon, a progress bar (tasks
completed in the shown period / (those + open tasks), or 100% if the list has no open task and only
completed tasks outside the period) and "open / done in the period / done in total" counts.

#### Scenario: List progress
- **GIVEN** a list with 3 open tasks and 1 task completed in the shown period
- **THEN** its progress bar is at 25%

#### Scenario: Quadrant distribution
- **GIVEN** 4 open tasks: 1 important and urgent, 1 important, and 2 neither
- **THEN** the card "Open tasks by quadrant" shows a stacked bar and the counts "1 (25%)", "1 (25%)", "0 (0%)" and "2 (50%)"

#### Scenario: List row
- **GIVEN** the interface is English and a list `Work` with 3 open tasks, 1 task completed in the shown period and 5 completed in total
- **THEN** its row shows the icon of `Work`, a bar at 25% and "3 open · 1 done in this period · 5 total"

#### Scenario: Only completed tasks outside the period
- **GIVEN** a list without open tasks whose tasks were all completed before the shown period
- **THEN** its progress bar is at 100%

#### Scenario: Follows the period
- **GIVEN** today is 2026-12-18 and a list with 3 open tasks, 1 task completed in December 2026 and 3 in November 2026
- **WHEN** the user shows "Nov 2026"
- **THEN** its progress bar is at 50%

### Requirement: Completed log

A card SHALL list the tasks completed in the shown period grouped by day, newest day first, with a
check mark in the list's color. The day SHALL be labeled `MM-DD <weekday>` for a week, month or
quarter and `YYYY-MM-DD <weekday>` for a year or a custom range. The card SHALL show the 50 newest
tasks and a button "Show 50 more" while more exist; with none it SHALL show an empty message.

#### Scenario: Empty period
- **GIVEN** the interface is English and nothing was completed in the shown period
- **THEN** the log card reads "Nothing completed in this period"

#### Scenario: Grouped by day
- **GIVEN** today is Friday 2026-12-18, the current week is shown, a task of the red list `Work` was completed on 2026-12-15 and two tasks on 2026-12-17
- **THEN** the log lists 12-17 with its two tasks first, then 12-15 with its task, each with a check mark in its list's color, the one of `Work` in red

#### Scenario: Past month
- **GIVEN** a task was completed on 2026-11-03
- **WHEN** the user shows "Nov 2026"
- **THEN** the log lists it under 11-03

#### Scenario: Show more
- **GIVEN** the interface is English and 120 tasks were completed in the shown period
- **THEN** the log lists the 50 newest and the button "Show 50 more"
- **WHEN** the user clicks it twice
- **THEN** all 120 tasks are listed and the button is gone

#### Scenario: Year labels
- **GIVEN** the year 2026 is shown and a task was completed on Tuesday 2026-03-03
- **THEN** its day is labeled "2026-03-03 Tue"

## RENAMED Requirements

- FROM: `### Requirement: This week's log`
- TO: `### Requirement: Completed log`
