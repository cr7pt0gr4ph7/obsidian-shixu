# statistics-and-reports Specification

## Purpose

Defines the "Statistics" section (KPIs and quadrant distribution for the present; for a chosen
period the summary, the chart or year heatmap, the "Completed by" card and the completed log; the tag
and list filters and the click-through from the figures to the tasks) and the Markdown daily, weekly,
monthly and year-in-review reports copied to the clipboard. All figures count top-level tasks only.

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

"Statistics" SHALL also show a card with the streak: the number of days with at least one completion,
counted back from today until a day without a completion ends it, where today and the days named in
"Rest in the streak" do not end it. The streak SHALL NOT be limited to a number of days. Below the
number the card SHALL read "Complete a task today to start one" for a streak of 0; otherwise
"Resting today" when today is a rest day or a day off without a completion, else "1 day bridged this
week" when this week's missed day lies within the streak, else "Keep up the steady pace". "Statistics"
SHALL also show a card with the number of open tasks and the number of them postponed or overdue.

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

#### Scenario: Long streak
- **GIVEN** a task was completed on each of the last 400 days
- **THEN** the streak card shows 400 days

#### Scenario: Resting today
- **GIVEN** "Rest days" has Saturday and Sunday, today is Saturday 2026-12-19, tasks were completed on December 17 and 18 and none today
- **THEN** the streak card shows 2 days and "Resting today"

#### Scenario: Bridged day named
- **GIVEN** "Allow one missed day a week" is on, today is Friday 2026-12-18, and tasks were completed on December 14, 15, 17 and 18 but not on December 16
- **THEN** the streak card shows 4 days and "1 day bridged this week"

#### Scenario: Chinese texts
- **GIVEN** the interface is Chinese, "Rest days" has Saturday, today is Saturday 2026-12-19, tasks were completed on December 18 and none today
- **THEN** the streak card reads "今天休息"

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

A card SHALL show the open tasks per quadrant, named as in "Matrix" (see matrix-board "Quadrants"), as a stacked bar and as counts with percentages. The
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
list progress"), "Tags", "Contexts" (see "Completed by contexts") and "Weekdays", the chosen tab kept until the view is closed. "Tags" SHALL
show the 8 tags with the most tasks completed in the shown period, most first and by name on a tie,
each with a bar relative to the highest count and its count; a task SHALL count for each of its
tags, including a tag that only one of its subtasks has, and a nested tag SHALL count as it is
written; case is ignored (see sidebar "Tags in different cases"). If more tags have completed tasks, a line SHALL give their number. "Weekdays" SHALL show a
bar and a count for each weekday from Monday to Sunday with the tasks completed on that weekday in
the period. With no completed task in the period, both tabs SHALL show an empty message instead.

#### Scenario: Top tags in different cases
- **GIVEN** in December 2026 the completed tasks `a #X`, `b #x` and `c #x`
- **WHEN** the tab "Tags" is shown for "Dec 2026"
- **THEN** it lists only `x`, with 3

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

### Requirement: Completed by contexts

While there are contexts, the "Completed by" card SHALL have the tab "Contexts" between "Tags" and
"Weekdays"; without contexts the tab SHALL NOT be shown, and "Lists" SHALL be shown if it was
chosen. "Contexts" SHALL show each context that has tasks completed in the shown period, most first
and by name on a tie, with its icon, a bar in its color relative to the highest count and its count,
followed by "Unassigned" with the completed tasks that belong to no context, if there are any. A task
SHALL count in each context it belongs to (see contexts "Tasks in a context"). With no completed task
in the period the tab SHALL show the empty message of the other tabs. A click on a row SHALL choose
that context or "Unassigned" as in "My contexts", and clear the choice if it is the chosen one; the
row of each chosen one SHALL be highlighted. Shift+click and Ctrl+click SHALL add and hide it as in "My contexts" (see
contexts "Several and excluded contexts"), and with Ctrl (Cmd on macOS) held the tooltip SHALL say what is hidden.

#### Scenario: Completed tasks per context
- **GIVEN** the contexts `Home` (tag `home`) and `Work` (tag `work`), and in the shown period the completed tasks `a #work`, `b #work/client`, `c #home #work`, `d` with the completed subtask `d1 #work`, and `e`
- **WHEN** the tab "Contexts" is shown
- **THEN** it lists `Work` with 4 and a full bar, `Home` with 1 and "Unassigned" with 1, both with a bar a quarter as long

#### Scenario: Context without completed tasks
- **GIVEN** the contexts `Home` and `Work`, and only tasks tagged `#work` completed in the shown period
- **THEN** "Contexts" lists only `Work`

#### Scenario: No contexts
- **GIVEN** there are no contexts
- **THEN** the card shows only the tabs "Lists", "Tags" and "Weekdays"

#### Scenario: Last context deleted
- **GIVEN** the tab "Contexts" is shown and `Work` is the only context
- **WHEN** the user deletes `Work`
- **THEN** the tab "Lists" is shown

#### Scenario: Nothing completed by context
- **GIVEN** the interface is English, the context `Work`, and nothing was completed in the shown period
- **THEN** "Contexts" reads "Nothing completed in this period"

#### Scenario: Choose a context from its row
- **GIVEN** the tab "Contexts" lists `Work`, `Home` and "Unassigned", and no task belongs to two contexts
- **WHEN** the user clicks the row `Work`
- **THEN** `Work` is chosen in "My contexts", every figure counts only tasks in `Work`, and the tab lists only `Work`, highlighted
- **WHEN** the user clicks the row `Work` again
- **THEN** no context is chosen and the tab lists all three rows

#### Scenario: Hide a context from its row
- **GIVEN** the interface is English, and the tab "Contexts" lists `Work`, `Home` and "Unassigned"
- **WHEN** the user holds Ctrl over the row `Work`
- **THEN** its tooltip reads "Show only tasks not in Work"
- **WHEN** the user clicks it
- **THEN** `Work` is hidden in "My contexts", and the tab lists `Home` and "Unassigned"

#### Scenario: Choose Unassigned from its row
- **WHEN** the user clicks the row "Unassigned"
- **THEN** "Unassigned" is chosen in "My contexts" and every figure counts only tasks that belong to no context

#### Scenario: Context row tooltip
- **GIVEN** the interface is English and no context is chosen
- **THEN** the row `Work` has the tooltip "Show only tasks in Work" and the row "Unassigned" the tooltip "Show only tasks that belong to no context"

#### Scenario: Leave repeating tasks out of the contexts
- **GIVEN** the context `Home`, and in the shown period 3 completed copies of a repeating task `#home` and the completed task `Fix tap #home`
- **WHEN** the user turns "Include repeating tasks" off
- **THEN** "Contexts" shows `Home` with 1

### Requirement: Repeating tasks in the breakdowns

The "Completed by" card SHALL have a switch "Include repeating tasks", on by default and kept until
the view is closed. While it is off, completed tasks that have a repeat rule SHALL be left out of the
tasks completed in the period on every tab. Every other figure of "Statistics" and every report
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

### Requirement: Statistics filters

While tag or list filters are active, every figure of "Statistics" (the header figures, the KPI
cards, the period summary, the chart or heatmap, the quadrant card, the "Completed by" card and the
completed log) SHALL count only the top-level tasks that the filters show on the task boards: tasks
that have every tag filtered for (themselves or through a subtask), are in one of the lists filtered
for, and are not excluded by a `-#tag` or `-List` filter. "Statistics" SHALL show the filter bar with
a removable pill per filter and the icon that removes all filters. The search text SHALL NOT be
applied, and the copied reports SHALL NOT be filtered.

#### Scenario: Filtered by a tag
- **GIVEN** today is 2026-12-18, the tasks `a #work` and `b` were completed today, and the tag filter `#work` is active
- **WHEN** "Statistics" is shown
- **THEN** the card "Done today" shows 1, the bar of December 18 counts 1 and the log lists only `a`

#### Scenario: Tag on a subtask
- **GIVEN** the tag filter `#work` is active and the completed task `c` has the subtask `c1 #work`
- **THEN** the statistics count `c`

#### Scenario: Filtered by a list
- **GIVEN** the list filter `Work` is active, `Work` has 3 open tasks and `Home` has 5
- **THEN** the card "Open tasks" shows 3, and the "Lists" tab shows only the row of `Work`

#### Scenario: Excluded tag
- **GIVEN** the interface is English, the filter `-#habit` is active, and in the shown period `Run #habit` was completed 20 times and `Fix tap` once
- **THEN** the period summary counts "1 done"

#### Scenario: Pills in Statistics
- **GIVEN** "My day" is filtered to `#x` and the list `Work`
- **WHEN** the user switches to "Statistics"
- **THEN** the filter bar shows the pills `#x ×` and `Work ×`, and the figures count only tasks tagged `#x` in `Work`
- **WHEN** the user clicks `Work ×`
- **THEN** the figures count all tasks tagged `#x`

#### Scenario: Remove all filters
- **GIVEN** "Statistics" is filtered to `#x` and `-Work`
- **WHEN** the user clicks the filter icon at the start of the filter bar
- **THEN** no filter is active and the figures count all tasks

#### Scenario: Search is not applied
- **GIVEN** the search holds `invoice` in "All"
- **WHEN** the user switches to "Statistics"
- **THEN** the figures count all tasks and no pill for `invoice` is shown

#### Scenario: Reports are not filtered
- **GIVEN** the tag filter `#work` is active and the tasks `a #work` and `b` were completed today
- **WHEN** the user clicks "Copy daily report" in "Statistics"
- **THEN** the report lists `a` and `b`

### Requirement: Filtering from the breakdowns

A click on a list row of the "Lists" tab or on a tag row of the "Tags" tab SHALL change the tag and
list filters as a click on that list name or tag chip in a task row does (see main-view "Filtering
from a task row"): a click SHALL replace the active tag and list filters with it, or clear it while
it is the only filter; a Shift+click SHALL add or remove it; with Ctrl (Cmd on macOS) held the filter
SHALL be the negative one. The rows SHALL show the tooltips of the task rows.

#### Scenario: Click a tag
- **GIVEN** the "Tags" tab lists `#x` with 5 and `#y` with 3, and no filter is active
- **WHEN** the user clicks the row `#x`
- **THEN** the tag filter `#x` is active, the pill `#x ×` is shown and every figure counts only tasks tagged `#x`

#### Scenario: Click the only filter again
- **GIVEN** the tag filter `#x` is the only filter
- **WHEN** the user clicks the row `#x`
- **THEN** no filter is active

#### Scenario: Click a list
- **GIVEN** the "Lists" tab shows `Home` and `Work`
- **WHEN** the user clicks the row `Work`
- **THEN** the list filter `Work` is active and the tab shows only the row of `Work`

#### Scenario: Add with Shift
- **GIVEN** "Statistics" is filtered to `Work`
- **WHEN** the user Shift+clicks the row `#x` on the "Tags" tab
- **THEN** the filters `Work` and `#x` are active

#### Scenario: Exclude with Ctrl
- **WHEN** the user Ctrl+clicks the row `#habit` on the "Tags" tab
- **THEN** the filter `-#habit` is active and the filter bar shows `-#habit ×`

#### Scenario: Tooltip
- **GIVEN** the interface is English
- **THEN** the row `#x` has the tooltip "Show only tasks tagged with #x" and the row `Work` the tooltip "Show only tasks from Work"

### Requirement: Log selection

A click or tap on a bar of the chart, a day of the year heatmap or a row of the "Weekdays" tab SHALL
select it: the completed log SHALL list only the tasks completed on the selected day, in the selected
week or month, or on the selected weekday within the shown period, the selected bar, day or row SHALL
be highlighted, and the log card SHALL show a removable pill with the selection (`<date> ×` for a
day, `<first day> ~ <last day> ×` for a week, the month for a month, the weekday for a weekday).
Clicking the selected item again or the pill SHALL clear the selection, selecting another item SHALL
replace it, and changing the period SHALL clear it. Empty slots, days after today and the grayed
bars of the period before SHALL NOT be selectable. The selection SHALL NOT change any other card.

#### Scenario: Select a day
- **GIVEN** the interface is English, the week from 2026-12-14 is shown, two tasks were completed on 2026-12-16 and one on 2026-12-15
- **WHEN** the user clicks the bar of 2026-12-16
- **THEN** the bar is highlighted, the log lists only the two tasks of December 16 and shows the pill `2026-12-16 ×`, and the period summary still counts "3 done"

#### Scenario: Clear by the pill
- **GIVEN** the bar of 2026-12-16 is selected
- **WHEN** the user clicks the pill `2026-12-16 ×`
- **THEN** the log lists all tasks of the period and no bar is highlighted

#### Scenario: Clear by clicking again
- **GIVEN** the bar of 2026-12-16 is selected
- **WHEN** the user clicks that bar again
- **THEN** the selection is cleared

#### Scenario: Select a week
- **GIVEN** the period "Q4 2026" is shown
- **WHEN** the user clicks the bar of the week from 2026-10-05
- **THEN** the log lists the tasks completed from 2026-10-05 to 2026-10-11 and shows the pill `2026-10-05 ~ 2026-10-11 ×`

#### Scenario: Select a heatmap day
- **GIVEN** the year 2026 is shown and 3 tasks were completed on 2026-03-14
- **WHEN** the user taps the cell of March 14
- **THEN** the log lists those 3 tasks and shows the pill `2026-03-14 ×`

#### Scenario: Select a weekday
- **GIVEN** the interface is English, the period "Nov 2026" is shown and tasks were completed on Wednesday 2026-11-04 and Wednesday 2026-11-18
- **WHEN** the user clicks the row "Wed" on the "Weekdays" tab
- **THEN** the log lists the tasks of November 18 and November 4 and shows the pill `Wed ×`

#### Scenario: Another selection replaces it
- **GIVEN** the bar of 2026-12-16 is selected
- **WHEN** the user clicks the bar of 2026-12-15
- **THEN** only the bar of 2026-12-15 is highlighted and the pill reads `2026-12-15 ×`

#### Scenario: Changing the period clears it
- **GIVEN** the bar of 2026-12-16 is selected
- **WHEN** the user clicks ‹
- **THEN** no selection is active and the log lists all tasks of the shown period

#### Scenario: Not selectable
- **GIVEN** today is 2026-12-03, the period "Dec 2026" is shown and "Show previous period" is on
- **WHEN** the user clicks the grayed bar of 2026-11-20
- **THEN** nothing is selected

#### Scenario: With a filter
- **GIVEN** the tag filter `#work` is active, and on 2026-12-16 the tasks `a #work` and `b` were completed
- **WHEN** the user clicks the bar of 2026-12-16
- **THEN** the log lists only `a`

### Requirement: Opening a task from the completed log

A click on a task in the completed log SHALL open it in the detail drawer.

#### Scenario: Open a completed task
- **GIVEN** the completed log lists the task `Pay rent`
- **WHEN** the user clicks it
- **THEN** `Pay rent` opens in the detail drawer and "Statistics" stays shown

#### Scenario: Reopened in the drawer
- **GIVEN** `Pay rent` was opened from the completed log
- **WHEN** the user reopens the task in the drawer
- **THEN** the completed log no longer lists it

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

The weekly report of a week SHALL be Markdown headed `## Weekly report · <monday> ~ <sunday>` with a
summary, the tasks completed in that week grouped by list with their completion dates, and the open
tasks dated in the week after it (`- [ ] [<list>] <title> (<date>)`). It SHALL be copied from "My week"
for the shown week, and from "Statistics" and by the command for the current week.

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

#### Scenario: Report of an earlier week
- **GIVEN** today is Friday 2026-12-18, `Draft` was completed on 2026-12-09, `Review` on 2026-12-15 and `Plan` is open and dated 2026-12-16
- **WHEN** the user copies the report of the week of 2026-12-07 to 2026-12-13 from "My week"
- **THEN** it lists `Draft` as done and `Plan` in the next week's plan, and not `Review`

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

### Requirement: Focused time in statistics

Once the focus log holds a session, "Statistics" SHALL show a card "Focused time" with the time
focused today, the time focused this week (Monday to today) compared with last week, and the time
focused in the last 30 days per list and per tag, longest first. Days are taken from the focus log
(see focus-timer "Focus log"). A session SHALL count for its list and for each of its tags; sessions
without tags SHALL be listed as "No tag". Tags that differ only in case SHALL be one, in the spelling the sidebar shows, or the one
used most in the log when no task has the tag. Without any session the card SHALL NOT be shown.

#### Scenario: Today and this week
- **GIVEN** today is Saturday 2026-12-19 and the focus log has sessions of 25m and 50m on 2026-12-19, 2h on 2026-12-15 and 1h on 2026-12-10
- **THEN** the card shows 1h15m for today, 3h15m for this week and 1h for last week

#### Scenario: Focused time of a tag in different cases
- **GIVEN** the focus log has `25m [[Work]] a [tags::Client]` and `30m [[Work]] b [tags::client]` in the last 30 days, and the task `- [ ] a #Client`
- **THEN** the card lists `#Client` with 55m

#### Scenario: Per list and tag
- **GIVEN** the focus log has, in the last 30 days, `25m [[Work]] Write report [tags::client, deep]` and `1h [[Home]] Taxes`
- **THEN** the card lists `Home` 1h before `Work` 25m, and the tags "No tag" 1h, `#client` 25m and `#deep` 25m

#### Scenario: No sessions yet
- **GIVEN** the focus log does not exist
- **THEN** "Statistics" shows no "Focused time" card

#### Scenario: Subtask sessions count for the list
- **GIVEN** the focus log has `25m [[Work]] Write report › Outline` today
- **THEN** today's 25m count for `Work`, and the number of completed tasks is unchanged

### Requirement: Focused time in reports

When the period of a report has focus sessions, its summary line SHALL end with
` | **Focused**: <time>` (daily: today; weekly: Monday to Sunday; monthly: the month). In all three
reports a completed task with spent time SHALL be followed by that time in parentheses, the task's
own plus its subtasks'. Without sessions and spent time the reports SHALL be unchanged.

#### Scenario: Daily report with focused time
- **GIVEN** the interface is English, today is Saturday 2026-12-19, `Pay rent [spent::45m]` in `Home` was completed today, nothing else is dated today, earlier or tomorrow, and the focus log has 1h10m of sessions today
- **THEN** the daily report has the line `- **Done today**: 1 | **To follow up**: 0 | **Focused**: 1h10m` and lists `- [x] [Home] Pay rent (45m)`

#### Scenario: Weekly report with focused time
- **GIVEN** today is Saturday 2026-12-19 and the focus log has 5h20m of sessions from 2026-12-14 to 2026-12-20
- **THEN** the summary line of the weekly report ends with ` | **Focused**: 5h20m`

#### Scenario: Monthly report with spent time
- **GIVEN** `A [spent::2h]` in `Work` was completed on 2026-11-03
- **WHEN** the report for November 2026 is generated
- **THEN** it lists `  - [x] A (2026-11-03) (2h)`

#### Scenario: Report without focus
- **GIVEN** the focus log has no session today and no task completed today has spent time
- **THEN** the daily report has no `**Focused**` and no times in parentheses

### Requirement: Rest in the streak

A day without a completion SHALL NOT end the streak, and SHALL NOT be counted in it, when it is a
rest day: a weekday chosen under "Rest days" or a day off (see planning-boards, "Days off"). With
"Allow one missed day a week" on, the same SHALL hold for one further day without a completion in
each week from Monday to Sunday, the one nearest to today. A completion on a rest day SHALL count.
Completed day-off tasks SHALL NOT count as completions. With no rest days, no day-off tag and the
toggle off, every day without a completion except today SHALL end the streak. The streak SHALL
follow the settings as they are now, also for past days.

#### Scenario: Weekend skipped
- **GIVEN** "Rest days" has Saturday and Sunday, today is Monday 2026-12-21, and tasks were completed on December 17, 18 and 21 but not on December 19 and 20
- **THEN** the streak card shows 3 days

#### Scenario: Completion on a rest day
- **GIVEN** "Rest days" has Saturday and Sunday, today is Monday 2026-12-21, and tasks were completed on December 18 and 19 but not on December 20 and not yet today
- **THEN** the streak card shows 2 days

#### Scenario: One missed day
- **GIVEN** "Allow one missed day a week" is on, today is Friday 2026-12-18, and tasks were completed on December 14, 15, 17 and 18 but not on December 16
- **THEN** the streak card shows 4 days

#### Scenario: Two missed days in a week
- **GIVEN** "Allow one missed day a week" is on, today is Friday 2026-12-18, and tasks were completed on December 14, 17 and 18 but not on December 15 and 16
- **THEN** the streak card shows 2 days

#### Scenario: Missed days in two weeks
- **GIVEN** "Allow one missed day a week" is on, today is Tuesday 2026-12-22, and tasks were completed on December 17, 19, 20 and 22 but not on December 18 and 21
- **THEN** the streak card shows 4 days

#### Scenario: Toggle off
- **GIVEN** "Allow one missed day a week" is off, today is Friday 2026-12-18, and tasks were completed on December 14, 15, 17 and 18 but not on December 16
- **THEN** the streak card shows 2 days

#### Scenario: Vacation
- **GIVEN** the day-off tag is `off`, the task `- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16`, today is Friday 2026-12-18, and tasks were completed on December 14, 17 and 18
- **THEN** the streak card shows 3 days

#### Scenario: Completed day-off task is not a completion
- **GIVEN** the day-off tag is `off`, today is 2026-12-18 and the only completed task is `- [x] Sick #off 📅 2026-12-18 ✅ 2026-12-18`
- **THEN** the streak card shows 0 days

#### Scenario: Every day is a rest day
- **GIVEN** "Rest days" has all seven weekdays, today is 2026-12-18 and the only completions were on December 1 and 10
- **THEN** the streak card shows 2 days

#### Scenario: Changing the rest days
- **GIVEN** today is Monday 2026-12-21, tasks were completed on December 17, 18 and 21 only, and the streak card shows 1 day
- **WHEN** the user adds Saturday and Sunday to "Rest days"
- **THEN** the streak card shows 3 days

### Requirement: Personal records

Below the cards, "Statistics" SHALL show the line "Longest streak: N days · Best day: M", where N
is the longest streak ever reached, by the rules of the streak card with the current settings, and
M the largest number of tasks completed on one day. Completed day-off tasks SHALL NOT count. While
no task was ever completed, the line SHALL NOT be shown.

#### Scenario: Records
- **GIVEN** today is 2026-12-18, tasks were completed on each day from November 2 to November 22, 9 of them on November 10, and one on December 18
- **THEN** the line reads "Longest streak: 21 days · Best day: 9"

#### Scenario: Current streak is the longest
- **GIVEN** today is 2026-12-18 and one task was completed on each of December 16, 17 and 18, and none before
- **THEN** the line reads "Longest streak: 3 days · Best day: 1"

#### Scenario: Records with rest days
- **GIVEN** "Rest days" has Saturday and Sunday, and tasks were completed on every Monday to Friday from December 7 to December 18, 2026, and on no other day
- **THEN** the line begins "Longest streak: 10 days"

#### Scenario: Nothing completed
- **GIVEN** no task was ever completed
- **THEN** the records line is not shown

#### Scenario: Records in a context
- **GIVEN** the context `Work` with the tag `work` is chosen, 2 tasks tagged `#work` and 5 tagged `#home` were completed on 2026-12-10, and nothing else
- **THEN** the line reads "Longest streak: 1 day · Best day: 2"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, the longest streak is 21 days and the best day has 9 completions
- **THEN** the line reads "最长连续 21 天 · 单日最多 9 项"

### Requirement: Goal streak

With "Show daily goal" set to N tasks a day, the second line of the streak card SHALL read "Goal reached
G days in a row", in place of its other texts, where G is the number of days with at least N
completions, counted back from today by the rules of the streak (see "Streak and open tasks cards"
and "Rest in the streak"): today does not end it while it is below the goal, and rest days, days off
and the week's one missed day do not end it. For G of 0 the line SHALL read "Goal: N tasks a day".
The card's number SHALL stay the streak of days with at least one completion. Days SHALL be judged
by the goal as it is set now. With "Show daily goal" off, the card SHALL be as without this requirement.

#### Scenario: Both figures
- **GIVEN** the daily goal is 3, today is 2026-12-18, and the completions per day were 1 on December 14, 3 on December 15, 4 on December 16, 3 on December 17 and 3 today
- **THEN** the streak card shows 5 days and "Goal reached 4 days in a row"

#### Scenario: Today below the goal
- **GIVEN** the daily goal is 3, today is 2026-12-18, 3 tasks were completed on each of December 16 and 17 and 1 today
- **THEN** the streak card shows 3 days and "Goal reached 2 days in a row"

#### Scenario: No goal day
- **GIVEN** the daily goal is 3, today is 2026-12-18, and 1 task was completed on each of December 17 and 18
- **THEN** the streak card shows 2 days and "Goal: 3 tasks a day"

#### Scenario: Rest days in the goal streak
- **GIVEN** the daily goal is 2, "Rest days" has Saturday and Sunday, today is Monday 2026-12-21, and 2 tasks were completed on each of December 17, 18 and 21 and none on December 19 and 20
- **THEN** the second line reads "Goal reached 3 days in a row"

#### Scenario: Day below the goal ends the goal streak
- **GIVEN** the daily goal is 2, "Allow one missed day a week" is off, today is 2026-12-18, and the completions per day were 2 on December 15, 1 on December 16, 2 on December 17 and 2 today
- **THEN** the streak card shows 4 days and "Goal reached 2 days in a row"

#### Scenario: Changing the goal
- **GIVEN** the daily goal is 2, today is 2026-12-18, 2 tasks were completed on each of December 16, 17 and 18, and the second line reads "Goal reached 3 days in a row"
- **WHEN** the user sets "Show daily goal" to 3
- **THEN** the second line reads "Goal: 3 tasks a day"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, the daily goal is 3 and the goal was reached on the last 4 days
- **THEN** the second line reads "连续 4 天达成目标"

#### Scenario: Goal off
- **GIVEN** "Show daily goal" is "Off" and tasks were completed on each of the last 3 days
- **THEN** the streak card shows 3 days and "Keep up the steady pace"

### Requirement: Working on and waiting in reports

In the daily and the weekly report, open tasks whose status has the type In progress SHALL be listed
under "Working on" and open tasks that are waiting (a status of the type Waiting/Blocked, or a
waiting field) under "Waiting", before the other open tasks and written with their box. A group
without tasks SHALL be left out. The numbers of the reports and of the statistics SHALL be as
before: these tasks are open tasks.

#### Scenario: Daily report
- **GIVEN** today is 2026-12-10 and the list `Work` with `- [/] Draft 📅 2026-12-10`, `- [&] Offer 📅 2026-12-10` and `- [ ] Call 📅 2026-12-10`
- **WHEN** the user copies the daily report
- **THEN** it lists `- [/] [Work] Draft` under "Working on", then `- [&] [Work] Offer` under "Waiting", then `- [ ] [Work] Call` among the open tasks

#### Scenario: No group without tasks
- **GIVEN** no task is in progress or waiting
- **THEN** the daily report has neither "Working on" nor "Waiting"
