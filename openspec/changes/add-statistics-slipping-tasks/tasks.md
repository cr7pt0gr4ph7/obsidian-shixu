Deferred: see the frontmatter of `proposal.md`. Prerequisite: `add-statistics-periods-and-year-view`
is implemented.

## 1. Figures and card

- [ ] 1.1 Compute the slipping tasks in `computeStats` (`packages/plugin/src/features/statistics/stats.ts`): days slipped, order, limit
      of 5, shelved tasks and subtasks left out. Verify: tests for "Most days first", "Overdue
      without auto-postpone", "At most five", "Shelved task", "Subtask" and "Not tied to the period".
- [ ] 1.2 Count the tasks that failed in the shown period and add them to the period summary.
      Verify: tests for both scenarios of "Failed tasks in the period".
- [ ] 1.3 Add the card to `StatsBoard.svelte` after the quadrant card, hidden when empty, with rows
      that open the detail drawer, and its styles. Verify: component tests for "One day", "Nothing
      slipped" and "Open a task".
- [ ] 1.4 Add the English and Chinese texts. Verify: the locale tests pass.

## 2. Traceability and docs

- [ ] 2.1 Annotate the code with `@tg: implements:: [[openspec:statistics-and-reports#Slipping tasks]]`
      and `@tg: implements:: [[openspec:statistics-and-reports#Failed tasks in the period]]`.
- [ ] 2.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:statistics-and-reports#<Requirement>#<Scenario>]]`.
- [ ] 2.3 Record the `Decision` section "Days slipped in statistics" in `lat.md/decisions.md` with
      `motivated_by` edges to `decisions#Auto-postpone overdue tasks` and
      `decisions#Shelving keeps the date`.
- [ ] 2.4 Update `lat.md/view.md` ("Statistics") and `lat.md/data-model.md` ("Postponed counter").
- [ ] 2.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace statistics-and-reports --gaps`, and close every gap they report.
