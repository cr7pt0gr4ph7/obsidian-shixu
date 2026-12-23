## Why

"Statistics" only looks at the last 14 or 30 days, while the vault keeps every completed task with
its date. A user cannot see how last month, last quarter or last year went, cannot tell on which
weekdays or for which tags work gets done, and has no yearly counterpart to the daily, weekly and
monthly reports.

This is the first of two changes. The second, `add-statistics-filters-and-click-through`, lets the
tag and list filters apply to "Statistics" and makes the charts select what the completed log shows.

## What Changes

- **Two zones.** The four KPI cards and "Open tasks by quadrant" stay as they are and always show
  the present. Everything below them shows one selected period.
- **Period selector** in the section: "Week", "Month", "Quarter", "Year" and "Custom", with ‹, › and
  "This week" / "This month" / "This quarter" / "This year". "Custom" has a "From" and a "To" date.
  "Statistics" opens on the current month; the choice is kept until the view is closed.
- **Period summary** above the chart: the number of tasks completed in the period and the difference
  to the period before. A period that is still running is compared with the same days of the period
  before, so a half month is not compared with a full one. No comparison is shown when nothing was
  completed before the period.
- **Chart per period**, replacing the 14/30-day chart: a bar per day for a week and a month, a bar
  per week for a quarter, a heatmap for a year. A click or tap on a bar shows its date and count
  under the chart, since phones have no tooltips.
- **"Show previous period" toggle** (off by default): while the current week, month or quarter is
  young, the chart is filled up with the grayed bars of the period before instead of empty slots.
- **Year heatmap** with the shading of the "My month" heatmap, in two layouts with a "Months" /
  "Weeks" switch: 12 rows of days (the default on every screen), or week columns. On a narrow
  screen the week columns scroll sideways.
- **"Completed by" card** with the tabs "Lists", "Tags" and "Weekdays". "Lists" is today's progress
  per list, for the period instead of the last 30 days. "Tags" shows the 8 tags with the most
  completed tasks, "Weekdays" the completed tasks per weekday. A switch "Include repeating tasks"
  (on by default) leaves the completed copies of repeating tasks out of the three tabs.
- **Completed log** for the period instead of this week only, 50 tasks at a time.
- **"Year in review"**: with a year selected, "Copy year in review" copies a Markdown summary of
  that year: totals, active days, longest streak, best day, busiest month, and counts per month,
  list, tag and weekday. It lists no single tasks.
- **Completed tasks without a `✅` date** count on their date in every figure and report, as they
  already do in the "My month" heatmap and the monthly report. **Changes existing figures**: the
  cards "Done today" and "Done this week", the streak, the daily and the weekly report now include
  such tasks.

Not part of this change: figures that need the created date (time to completion, created vs.
completed, age of open tasks), a list of the most postponed tasks, and filtering "Statistics" by
list or tag (second change).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `statistics-and-reports`: "Trend chart" and "Quadrant distribution and list progress" follow the
  selected period; "This week's log" becomes "Completed log". New requirements: "Statistics period",
  "Period summary", "Previous period in the chart", "Year heatmap", "Completed by tags and
  weekdays", "Repeating tasks in the breakdowns", "Completion day" and "Year in review".

## Impact

- Requirements modified: [[openspec:statistics-and-reports#Trend chart]],
  [[openspec:statistics-and-reports#Quadrant distribution and list progress]],
  [[openspec:statistics-and-reports#This week's log]] (renamed to "Completed log").
- Requirements added to `statistics-and-reports`: "Statistics period", "Period summary", "Previous
  period in the chart", "Year heatmap", "Completed by tags and weekdays", "Repeating tasks in the
  breakdowns", "Completion day", "Year in review".
- Requirements whose figures change through "Completion day", without a change of their text:
  [[openspec:statistics-and-reports#KPI cards]],
  [[openspec:statistics-and-reports#Streak and open tasks cards]],
  [[openspec:statistics-and-reports#Daily report]], [[openspec:statistics-and-reports#Weekly report]].
- lat.md sections to update: [[view#The Quiet Tasks view#Section#Statistics]], [[view#The Quiet Tasks view#Report]],
  [[architecture#Architecture#View#Statistics and reports]].
- Decisions that bind the area: [[decisions#Count top-level tasks in statistics]] (kept),
  [[decisions#Next occurrence as a new copy]] (completed copies of repeating tasks count; the
  switch only affects the breakdown tabs), [[decisions#One view with sections]].
- Constraints that bind the area: [[constraints#Touch devices and small screens]] (no tooltips on
  touch, charts must fit 360 pixels).
- Code: `src/stats.ts` (`computeStats`, the report builders), `src/view/boards/StatsBoard.svelte`,
  `src/view/context.svelte.ts` (period state instead of `statsTrendDays`),
  `src/view/header/actions.ts` (copying the year review), `src/styles/_stats.scss`,
  `src/locales/en.json` and `zh.json`.
- Tests: `test/stats.test.ts` and the statistics tests under `test/ui/` and `test/view/`.
- No change to list files or settings.
