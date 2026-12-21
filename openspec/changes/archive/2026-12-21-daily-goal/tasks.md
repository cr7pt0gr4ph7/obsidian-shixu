Depends on the changes `day-complete` (the "Motivation" section) and `streak-care` (the streak
helper, days off).

## 1. Setting

- [x] 1.1 Add `dailyGoal: number` (0 = off, default 0) to `ShixuSettings` in `src/settings.ts`,
      reading anything but a whole number from 1 to 10 as 0, and the selector to "Motivation" in
      `src/settings-view.ts` with English and Chinese texts. Verify: tests for every scenario of
      "Daily goal setting".
- [x] 1.2 Annotate the code with `@tg: implements:: [[openspec:settings#Daily goal setting]]` and
      each test with `@tg: verifies::` for its scenario.

## 2. Ring in "My day"

- [x] 2.1 Add a helper for the number of top-level tasks completed today (unfiltered, day-off tasks
      left out), reusing `completionsByDay` from `streak-care`. Verify: unit tests for "Task of
      another day completed today", "Subtasks do not count" and "Filters do not change the ring".
- [x] 2.2 Render the ring (an SVG circle with a stroke for the share, a check mark when closed) in
      the header of today's card in `src/view/boards/DayBoard.svelte`, with the tooltip attachment
      and an `aria-label`; style it in `src/styles/`. Verify: component tests for "Below the goal",
      "Goal reached", "Beyond the goal", "Nothing completed yet", "Reopening a task", "Only today's
      card", "Chinese interface" and "Goal off".
- [x] 2.3 Annotate the code with `@tg: implements:: [[openspec:planning-boards#Daily goal ring]]` and
      each test with `@tg: verifies::` for its scenario.

## 3. Heatmap marker

- [x] 3.1 In `src/view/boards/MonthBoard.svelte`, mark cells whose completed count (without day-off
      tasks) is at least the goal, extend the tooltip and add the legend entry. Verify: component
      tests for every scenario of "Goal days in the heatmap"; the tests of "My month heatmap" pass
      unchanged.
- [x] 3.2 Annotate the code with `@tg: implements:: [[openspec:planning-boards#Goal days in the
      heatmap]]` and each test with `@tg: verifies::` for its scenario.

## 4. Goal streak

- [x] 4.1 In `computeStats` (`src/stats.ts`), compute the goal streak with the streak helper and
      "at least N completions" as the counting rule, and set the card's second line while a goal is
      set. Verify: tests for every scenario of "Goal streak".
- [x] 4.2 Annotate the code with `@tg: implements:: [[openspec:statistics-and-reports#Goal streak]]`
      and each test with `@tg: verifies::` for its scenario.

## 5. Documentation and checks

- [x] 5.1 Record in `lat.md/decisions.md` as a `Decision` section "Daily goal as a number of
      completions": the choice, the rejected options "clear the day" and "important tasks" (not
      derivable for past days) and "stored goal history", with `motivated_by:: [[decisions#Plain
      Markdown as the only data store]]`, `motivated_by:: [[decisions#Auto-postpone overdue tasks]]`
      and `motivated_by:: [[decisions#Count top-level tasks in statistics]]`.
- [x] 5.2 Update `lat.md/view.md` ("Planning boards", "Statistics") and `lat.md/settings.md` with
      `defines::` edges to the new requirements; keep the capabilities in the files' `openspec:`
      frontmatter.
- [x] 5.3 Describe the daily goal in `README.md`, in English and Chinese.
- [x] 5.4 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 5.5 In Obsidian, set the goal to 2 and complete two tasks. Verify: the ring fills and closes,
      today's cell in "My month" gets the marker and the streak card names the goal streak; with
      "Off", all three are gone. Check light and dark theme and a width below 760 px.
- [x] 5.6 Run `tg check`, `tg ontology check` and `tg trace --gaps` for `planning-boards`,
      `statistics-and-reports` and `settings`, and close every gap they report.
