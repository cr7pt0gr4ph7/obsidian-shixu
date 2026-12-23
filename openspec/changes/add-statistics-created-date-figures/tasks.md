Deferred: see the frontmatter of `proposal.md`. Prerequisite: `add-statistics-periods-and-year-view`
is implemented.

## 1. Figures and card

- [ ] 1.1 Compute coverage and the three parts in `computeStats` (`packages/plugin/src/features/statistics/stats.ts`), with the
      thresholds (20 tasks, half) as named constants and repeating tasks left out. Verify: tests for
      all scenarios of "Created date coverage".
- [ ] 1.2 Compute the median and the spread of the time to completion. Verify: tests for all
      scenarios of "Time to completion".
- [ ] 1.3 Compute "created" and "completed" for the period and the rule for the earliest created
      date. Verify: tests for all scenarios of "Created and completed".
- [ ] 1.4 Compute the age buckets of the open tasks. Verify: tests for "Spread" and "Bucket limits".
- [ ] 1.5 Add the "Flow" card to `StatsBoard.svelte` after "Completed by", with its parts, the
      "based on" lines and its styles; hidden without parts. Verify: component tests for "No created
      dates", "Basis is stated", "Follows the period" and "Not tied to the period".
- [ ] 1.6 Add the English and Chinese texts. Verify: the locale tests pass.

## 2. Check in Obsidian

- [ ] 2.1 In a test vault with created dates on about half of the tasks, check the card in a 1200
      pixel and a 360 pixel wide window. Verify: the bars and labels fit without scrolling sideways.

## 3. Traceability and docs

- [ ] 3.1 Annotate the code with `@tg: implements:: [[openspec:statistics-and-reports#<Requirement>]]`
      for "Created date coverage", "Time to completion", "Created and completed" and "Age of open
      tasks".
- [ ] 3.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:statistics-and-reports#<Requirement>#<Scenario>]]`.
- [ ] 3.3 Record the `Decision` sections "Created-date figures need coverage" and "Repeating tasks
      are left out of flow figures" (`motivated_by` `decisions#Next occurrence as a new copy`) in
      `lat.md/decisions.md`, and add a `constrains` edge from
      `constraints#Vault files change outside the plugin` to "Time to completion".
- [ ] 3.4 Update `lat.md/view.md` ("Statistics") and `lat.md/data-model.md` ("Task dates").
- [ ] 3.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace statistics-and-reports --gaps`, and close every gap they report.
