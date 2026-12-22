Prerequisite: `add-statistics-periods-and-year-view` is implemented.

## 1. Filters in Statistics

- [x] 1.1 Pass the view's tag and list filters to `computeStats` in `src/stats.ts` and count only
      the top-level tasks they show, with the same matching function the task boards use. Verify:
      tests for "Filtered by a tag", "Tag on a subtask", "Filtered by a list" and "Excluded tag".
- [x] 1.2 Keep "Statistics" shown when a tag is selected there (the tag selection in
      `src/view/context.svelte.ts`); "Memos" still switches to "All". Verify: tests for "Tag from
      Statistics stays in Statistics" and "Tag from Memos switches to All".
- [x] 1.3 Show the filter bar in "Statistics" (`src/view/header/FilterBar.svelte`) with the tag and
      list pills and the "remove all" icon, without a query pill, and pad the board by its height.
      Verify: tests for "Pills in Statistics", "Remove all filters" and "Search is not applied".
- [x] 1.4 Keep the report builders unfiltered. Verify: a test for "Reports are not filtered".

## 2. Rows, selection and log

- [x] 2.1 Make the rows of the "Lists" and "Tags" tabs clickable with the click handling and
      tooltips of the tag chips and list names in task rows; reuse that code instead of copying it.
      Verify: component tests for all scenarios of "Filtering from the breakdowns".
- [x] 2.2 Add the log selection to the view context (day, week, month or weekday), clear it when the
      period changes, and filter the log in `computeStats`. Verify: tests for "Select a day", "Select
      a week", "Select a weekday", "Changing the period clears it" and "With a filter".
- [x] 2.3 Make bars, heatmap days and weekday rows buttons that select, with a highlighted state, a
      visible focus ring and the pill in the log card. Verify: component tests for "Clear by the
      pill", "Clear by clicking again", "Select a heatmap day", "Another selection replaces it" and
      "Not selectable".
- [x] 2.4 Open the detail drawer from a log row. Verify: tests for both scenarios of "Opening a task
      from the completed log".
- [x] 2.5 Add the English and Chinese texts. Verify: the locale tests pass.

## 3. Check in Obsidian

- [ ] 3.1 In a test vault, filter "Statistics" from the sidebar, from the "Tags" tab and from a task
      row on another board, in a 1200 pixel and a 360 pixel wide window. Verify: the pills, the
      figures and the drawer behave as in the scenarios, and taps select on the phone width.
      Not done yet: launching Obsidian was blocked in the agent's container. The layout was checked in
      Chromium with the built stylesheet and the board's markup at 1200 and 360 pixels instead.

## 4. Traceability and docs

- [x] 4.1 Annotate the code with `@tg: implements:: [[openspec:statistics-and-reports#<Requirement>]]`
      for "Statistics filters", "Filtering from the breakdowns", "Log selection" and "Opening a task
      from the completed log", and check the annotation of `[[openspec:main-view#Tag filter]]`.
- [x] 4.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`.
- [x] 4.3 Record in `lat.md/decisions.md` the `Decision` sections "Shared filters apply to
      statistics" (`motivated_by` `decisions#One view with sections`) and "Chart selections narrow
      the log only", and add a `constrains` edge from `constraints#Touch devices and small screens`
      to "Log selection".
- [x] 4.4 Update `lat.md/view.md` ("Statistics"), `lat.md/data-model.md` ("Tag": the filter also
      applies to statistics) and the `README.md` section on statistics.
- [x] 4.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check`,
      `tg trace statistics-and-reports --gaps` and `tg trace main-view --gaps`, and close every gap
      they report.
