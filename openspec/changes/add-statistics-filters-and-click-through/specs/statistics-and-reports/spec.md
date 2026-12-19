## ADDED Requirements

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
