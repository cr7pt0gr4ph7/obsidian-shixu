## Why

The statistics cover every list and tag at once, so they cannot answer "how did `#work` go this
quarter?", and the charts are a dead end: a tall bar or a busy tag shows a number, but not the tasks
behind it.

This is the second of two changes and builds on `add-statistics-periods-and-year-view`, which adds
the period selector, the "Completed by" card and the completed log for a period.

## What Changes

- **The tag and list filters apply to "Statistics".** While filters are active, every figure of the
  section counts only the tasks the filters show on the task boards, and the filter bar shows the
  usual pills. **Changes existing behavior**: selecting a tag in the sidebar while "Statistics" is
  shown no longer switches to "All"; the tag is applied to the statistics instead. "Memos" keeps
  switching to "All".
- **Rows that filter.** A click on a list in the "Lists" tab or a tag in the "Tags" tab of
  "Completed by" sets the filter, exactly as a click on a tag chip or list name in a task row does,
  including Shift to add and Ctrl/Cmd to exclude.
- **Charts that select.** A click on a bar, a heatmap day or a weekday row narrows the completed log
  to that day, week, month or weekday of the period. A pill in the log shows the selection and
  removes it.
- **Tasks that open.** A click on a task in the completed log opens it in the detail drawer.
- The copied reports are not filtered, and the search box stays out of "Statistics".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `main-view`: "Tag filter" no longer leaves "Statistics" when a tag is selected.
- `statistics-and-reports`: new requirements "Statistics filters", "Filtering from the breakdowns",
  "Log selection" and "Opening a task from the completed log".

## Impact

- Requirement modified: [[openspec:main-view#Tag filter]].
- Requirements added to `statistics-and-reports`: "Statistics filters", "Filtering from the
  breakdowns", "Log selection", "Opening a task from the completed log".
- Requirements that now also hold in "Statistics", without a change of their text:
  [[openspec:main-view#Filter pills]], [[openspec:main-view#Removing all filters]],
  [[openspec:main-view#Filtering from a task row]] (its click rules are reused).
- lat.md sections to update: [[view#The Quiet Tasks view#Section#Statistics]], [[data-model#Data model#Tag]],
  [[architecture#Architecture#View#Statistics and reports]].
- Decisions that bind the area: [[decisions#One view with sections]] (filters are shared by all
  boards; this change removes the exception for "Statistics"),
  [[decisions#Count top-level tasks in statistics]].
- Constraints that bind the area: [[constraints#Touch devices and small screens]] (selection by tap,
  no modifier keys on touch).
- Code: `src/stats.ts` (`computeStats` takes the task filter), `src/view/boards/StatsBoard.svelte`,
  `src/view/header/FilterBar.svelte` (shown in "Statistics"), the tag selection in
  `src/view/context.svelte.ts`, `src/styles/_stats.scss`, `src/locales/`.
- Depends on `add-statistics-periods-and-year-view`; implement and archive that change first.
