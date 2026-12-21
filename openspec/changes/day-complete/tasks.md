## 1. Day counts

- [ ] 1.1 In `src/view/boards/days.ts`, add a helper that returns a day's counts from its rows:
      `done`, `failed`, `open that ends on the day` and `open that continues` (multi-day, date after
      the day). Verify: unit tests for a plain day, a failed task, a multi-day task on a middle and
      on its last day, a start-date-only task and an overdue task on today.
- [ ] 1.2 Use the helper for the progress bar in `src/view/boards/DayBoard.svelte`: `total = done +
      open that ends on the day`, on the filtered rows as today. Verify: tests for the scenarios
      "Failed tasks are left out of the total", "Multi-day task that continues" and "Multi-day task
      on its last day"; replace the test of the removed scenario "Failed tasks count toward the total".
- [ ] 1.3 Change the annotations that cite `[[openspec:planning-boards#Day progress]]`
      (`DayBoard.svelte`, `test/ui/planning-boards.test.ts`, `lat.md/`) to
      `[[openspec:planning-boards#Day progress bar]]`, and annotate each test with `@tg: verifies::
      [[openspec:planning-boards#Day progress bar#<Scenario>]]`.

## 2. The "Day complete" line

- [ ] 2.1 Compute today's completeness from the unfiltered rows of today (`rowsForDay` without the
      search, the filters, the context and "Hide completed"; shelved tasks skipped). Verify: tests
      for "Open task left", "Overdue task keeps the day open", "Only failed tasks", "Running
      multi-day task", "Shelved task", "Filters do not complete the day" and "Chosen context does
      not complete the day".
- [ ] 2.2 Render the line as the first element of today's card body in `DayBoard.svelte`, in place
      of the empty hint when the card shows no rows; add the strings `Day complete · {{count}} done`
      and `今日已完成 · 共 {{count}} 项` to `src/locales/en.json` and `zh.json`. Verify: component tests
      for "Last task of the day", "Hide completed", "Today as the second card", "Only today's card"
      and "Chinese interface".
- [ ] 2.3 Draw the check mark once: keep the date for which it was drawn in the view context (memory
      only), draw it when the day turns complete while "My day" is mounted, and skip the drawing
      under `prefers-reduced-motion`. Verify: tests for "New task after the day is complete",
      "Opening the view on a complete day" and "Reduced motion".
- [ ] 2.4 Style the line and the check mark in `src/styles/` (muted text, the green of the progress
      bar, no layout shift of the rows below when it appears). Verify: in Obsidian, light and dark
      theme, desktop width and below 760 px.
- [ ] 2.5 Annotate the code with `@tg: implements:: [[openspec:planning-boards#Day complete]]` and
      each test with `@tg: verifies:: [[openspec:planning-boards#Day complete#<Scenario>]]`.

## 3. Setting

- [ ] 3.1 Add `showDayComplete: boolean` (default `true`) to `ShixuSettings` in `src/settings.ts`
      and a "Motivation" section with the toggle to the setting definitions in
      `src/settings-view.ts`, after "Customizations"; add the English and Chinese names and
      descriptions. Verify: tests for "Motivation section", "Turning the line off" and "Setting off".
- [ ] 3.2 Annotate the code with `@tg: implements:: [[openspec:settings#Motivation settings]]` and
      each test with `@tg: verifies:: [[openspec:settings#Motivation settings#<Scenario>]]`.

## 4. Documentation and checks

- [ ] 4.1 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections: "A finished
      day is derived, not stored" (`motivated_by:: [[decisions#Plain Markdown as the only data
      store]]`, `motivated_by:: [[decisions#Auto-postpone overdue tasks]]`) and "Day progress leaves
      out what cannot be finished today" (`motivated_by:: [[data-model#Task dates#Multi-day task]]`).
- [ ] 4.2 Update `lat.md/view.md` ("Planning boards": the line and the bar's total) and
      `lat.md/settings.md` ("Settings": the "Motivation" section), with `defines::` edges to the new
      requirements; keep `planning-boards` and `settings` in the files' `openspec:` frontmatter.
- [ ] 4.3 Mention the line in `README.md` under "My Day" in English and Chinese.
- [ ] 4.4 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 4.5 In Obsidian, complete the last task of today in "My day". Verify: the line appears with the
      drawn check mark, the bar reads 100%, and after `app:reload` the line is shown without drawing.
- [ ] 4.6 Run `tg check`, `tg ontology check`, `tg trace planning-boards --gaps` and `tg trace
      settings --gaps` and close every gap they report.
