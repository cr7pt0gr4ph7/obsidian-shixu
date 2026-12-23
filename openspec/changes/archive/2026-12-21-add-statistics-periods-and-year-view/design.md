## Context

`computeStats` in `src/stats.ts` walks all top-level tasks once and returns everything
`StatsBoard.svelte` shows; the only view state is `statsTrendDays` (14 or 30) on the view context.
The charts are plain HTML blocks sized with CSS (`.qx-bar-chart`, `.qx-stack-bar`), not SVG, and the
plugin has no chart library. The "My month" heatmap shades days in five levels (`.hm-0` … `.hm-4`).

What the data supports: every completed task has a `✅` date unless its line was written by hand or
imported without one, and reopening a task removes it. Completing a repeating task leaves one
completed line per occurrence, which keeps its `🔁` rule. The created date `➕` is only written with
a setting that is off by default, and the postponed counter counts days, not postponements, and is
reset in several situations.

## Goals / Non-Goals

**Goals:**

- Look at any past week, month, quarter or year, and at a free range.
- Compare a period with the one before without misleading on a period that is still running.
- A year view and a yearly report.
- The section stays calm: two zones, one period control, three cards below the chart.
- Every chart is readable and usable at 360 pixels and without hover.

**Non-Goals:**

- Figures from the created date: time from creation to completion, created vs. completed, age of
  open tasks. Too few vaults have the data.
- Postponement figures and a list of the most postponed tasks.
- Filtering by list or tag and selecting chart parts for the log (second change).
- Saving the period or any switch in the settings.

## Decisions

1. **Calendar periods with navigation.** The period is a calendar week (Monday to Sunday), month,
   quarter or year that the user pages through, or a custom range.
   - *Rejected:* rolling windows (last 7, 30, 90, 365 days), as the chart works today. They always
     fill the chart, but they cannot show a past period, and "the last 365 days" is not a year a
     report can be named after.
   - motivated_by [[view#The Quiet Tasks view#Report]]: the reports and "My month" already use calendar
     weeks and months.
2. **A running period is compared with the same days of the period before.** On December 18 the
   month is compared with November 1 to 18. A past period is compared with the whole period before,
   a custom range with the same number of days directly before it.
   - *Rejected:* always comparing with the whole previous period: every running period would look
     like a decline until its last day.
   - No comparison is shown when no task was completed before the first day of the period, since
     "+42" against nothing says nothing.
3. **"Show previous period" is a toggle, off by default.** With it, the chart of a running week,
   month or quarter ends with today's bar and is filled up at the left with grayed bars of the
   period before.
   - *Rejected:* always filling up. The chart would no longer show the period named above it.
   - *Rejected:* never filling up. Early in a period the chart is mostly empty slots.
4. **One completion day for every figure.** A completed task counts on its `✅` date, and on its
   date if it has none. The "My month" heatmap and the monthly report already do this; the cards,
   the streak, the chart, the daily and the weekly report ignore such tasks today.
   - *Rejected:* ignoring them everywhere: strictly true, but tasks would vanish from "My month".
   - *Rejected:* leaving both rules: a year's total would differ from the sum of its monthly reports.
   - Consequence (bad): the date is the planned day, not the day the task was done, and may lie in
     the future. Such a task counts once that day is reached.
   - motivated_by [[openspec:planning-boards#My month heatmap]].
5. **Repeating tasks count; a switch leaves them out of the breakdowns only.** Totals, charts, the
   heatmap, the streak, the log and the reports always include the completed copies of repeating
   tasks. The "Completed by" card has "Include repeating tasks", on by default.
   - *Rejected:* a switch for the whole section: it would contradict the reason the copies exist.
   - *Rejected:* no switch: a daily habit makes its tag and list the top entry and flattens the
     weekday bars.
   - motivated_by [[decisions#Next occurrence as a new copy]].
6. **Charts stay HTML blocks; no chart library.** Bars, the stacked bar and both heatmap layouts are
   grids of blocks. Nothing here needs lines or curves.
   - *Rejected:* a chart library: bundle size and theming work for five simple charts.
   - *Rejected:* hand-written SVG: no gain over CSS grids for rectangles, and text in SVG does not
     follow the theme's font sizes.
7. **Two year layouts, "Months" by default.** "Months" (12 rows of up to 31 days) shows the whole
   year at 360 pixels and reads like a calendar. "Weeks" (week columns, weekdays as rows) shows the
   weekday rhythm but is 53 columns wide and scrolls sideways on a phone.
   - *Rejected:* "Weeks" on desktop and "Months" on phones only: the user asked to choose.
   - motivated_by [[constraints#Touch devices and small screens]].
8. **A value line instead of tooltips on touch.** A click or tap on a bar or a heatmap day shows
   its tooltip text under the chart. Tooltips stay for pointers.
   - motivated_by [[constraints#Touch devices and small screens]].
9. **Period controls live in the board.** They sit in a bar above the chart and wrap on a phone, as
   the 14/30-day switch and the report buttons of "Statistics" are in the board today. The header of
   "Statistics" keeps showing only its title, and the `⋯` menu needs no new entries.
   - *Rejected:* date navigation in the header as in "My month": on a phone it would have to move
     into the `⋯` menu, two taps away from the chart it changes.
10. **View state for the session.** Period, custom range, the three switches and the selected tab
    are fields of the view context and are lost when the view closes, like the 14/30-day choice
    today.
    - *Rejected:* settings: more persisted state for choices that are one click away.
11. **The year review summarizes, it does not list tasks.** A year can hold thousands of completed
    tasks; the monthly reports hold the lists.
12. **Lists become a tab of "Completed by".** The progress rows per list keep their look and meaning
    and move into the card that also holds the tags and weekdays, so the section gains one card,
    not three.

## Constraints

- [[constraints#Touch devices and small screens]] binds "Trend chart", "Year heatmap" and "Statistics
  period": no information may be reachable by hover only, and no chart may need more than 360
  pixels except inside its own scrolling area.
- [[decisions#Count top-level tasks in statistics]] binds every new figure. A tag counts for a task
  if the task or one of its subtasks has it, as in the tag filter, but the task counts once.

## Risks / Trade-offs

- Existing numbers change for vaults with completed tasks without `✅` → named in the proposal and
  in the release notes.
- A custom range of several years gives many monthly bars → the chart stays readable up to
  about three years; beyond that see Open Questions.
- `computeStats` now depends on more state → it takes one options object (period, switches, now)
  and stays a pure function, so it remains testable without a DOM.

## Open Questions

- Custom ranges longer than three years: cap the range, or add quarterly bars? The spec currently
  goes up to monthly bars without a cap.
- Should a command "Copy year in review" exist next to "Copy daily report"? Not specified here.
