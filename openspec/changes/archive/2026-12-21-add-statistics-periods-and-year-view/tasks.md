## 1. Figures

- [x] 1.1 Add a period type (kind, first day, last day) and helpers in `src/stats.ts` for the
      period that contains a day, the period before and after, its label and the comparison range.
      Verify: tests for the scenarios of "Statistics period" (labels, another kind of period, custom
      range with swapped dates) and of "Period summary".
- [x] 1.2 Add one function for a task's completion day (completion date, else its date) and use it
      in `computeStats` and in the daily, weekly and monthly report builders. Verify: tests for the
      scenarios of "Completion day"; the existing statistics and report tests still pass.
- [x] 1.3 Make `computeStats` take an options object (period, "Show previous period", "Include
      repeating tasks", now) and return the period summary, the chart bars (daily, weekly, monthly,
      empty slots, grayed bars of the period before), the list rows for the period, the tag and
      weekday rows and the log for the period. Verify: tests for the scenarios of "Trend chart",
      "Previous period in the chart", "Quadrant distribution and list progress", "Completed by tags
      and weekdays", "Repeating tasks in the breakdowns" and "Completed log".
- [x] 1.4 Compute the year heatmap (levels as in "My month", today, later days, active days) for
      both layouts. Verify: tests for "Levels and tooltip", "Today and later days" and "Active days".
- [x] 1.5 Add `buildYearReviewMarkdown(store, year, now)` in `src/stats.ts`. Verify: tests for all
      scenarios of "Year in review" except the clipboard ones.

## 2. Board

- [x] 2.1 Replace `statsTrendDays` on the view context by the period state, the custom range, the
      switches "Show previous period" and "Include repeating tasks", the heatmap layout and the tab
      of "Completed by". Verify: tests for "Period kept for the session" and "Tab kept for the
      session".
- [x] 2.2 Add the period bar to `StatsBoard.svelte` (choices, label, ‹, ›, "This …", "From" / "To",
      "Show previous period", "Copy year in review") and its styles; it wraps below 760 pixels.
      Verify: component tests for "Current month by default", "Previous month", "Custom range" and
      "Disabled for a past period".
- [x] 2.3 Draw the bar chart from the new data, with empty slots, grayed bars and the value line
      under the chart. Verify: component tests for "Month", "Week", "Tap a bar" and "Young month
      filled up".
- [x] 2.4 Add the year heatmap in the "Months" and "Weeks" layouts with the layout switch, the legend
      and the value line; reuse the `.hm-*` levels. Verify: component tests for "Months layout by
      default", "Weeks layout" and "Tap a day".
- [x] 2.5 Add the "Completed by" card with its three tabs and the switch, moving the list rows into
      the tab "Lists". Verify: component tests for "List row", "Top tags", "More than 8 tags",
      "Weekdays" and "Leave out a daily habit".
- [x] 2.6 Show the log for the period with "Show 50 more". Verify: component tests for "Past month",
      "Show more" and "Year labels".
- [x] 2.7 Add `copyYearReview(ctx, year)` in `src/view/header/actions.ts` with the notices "Year in
      review copied to clipboard" and "Year in review generated". Verify: tests for "Only offered
      for a year" and "Clipboard unavailable".
- [x] 2.8 Add the English and Chinese texts to `src/locales/`. Verify: the locale tests pass and no
      new text is hard-coded.

## 3. Check in Obsidian

- [ ] 3.1 In a test vault with a year of completed tasks, page through weeks, months, quarters and
      years in a 1200 pixel and a 360 pixel wide window, in the light and the dark theme. Verify:
      no chart makes the board scroll sideways; "Weeks layout on a phone" holds.
- [ ] 3.2 Copy the year in review and paste it into a note. Verify: it renders as in "Report
      contents".
      Not done yet: launching Obsidian was blocked in the agent's container. The layout was checked in
      Chromium with the built stylesheet and the board's markup at 1200 and 360 pixels instead.

## 4. Traceability and docs

- [x] 4.1 Annotate the code that implements each new or changed requirement with
      `@tg: implements:: [[openspec:statistics-and-reports#<Requirement>]]`: "Statistics period",
      "Period summary", "Previous period in the chart", "Year heatmap", "Completed by tags and
      weekdays", "Repeating tasks in the breakdowns", "Completion day", "Year in review", "Trend
      chart", "Quadrant distribution and list progress". Change the annotations of "This week's log"
      in `src/stats.ts` and `StatsBoard.svelte` to "Completed log".
- [x] 4.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:statistics-and-reports#<Requirement>#<Scenario>]]`, and update the
      annotations of the renamed and removed scenarios of "Trend chart" and "This week's log".
- [x] 4.3 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      `motivated_by` edges: "Calendar periods in statistics", "Running periods compare the same
      days", "One completion day for every figure", "Repeating tasks count in statistics", "Charts
      without a library", "Two year heatmap layouts". Add `constrains` edges from
      `constraints#Touch devices and small screens` to "Year heatmap" and "Trend chart".
- [x] 4.4 Update `lat.md/view.md` ("Statistics", "Report"), `lat.md/architecture.md` ("Statistics
      and reports") and the `README.md` section on statistics; `statistics-and-reports` stays in the
      `openspec:` frontmatter of `lat.md/view.md`.
- [x] 4.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace statistics-and-reports --gaps`, and close every gap they report.
