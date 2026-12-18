## 1. This weekend on a Sunday

- [ ] 1.1 In `src/parser/quickAdd.ts`, add the keyword key `thisWeekend` (`this weekend`; `本周末`,
      `这周末`) to the dates group, remove `this weekend` from `weekend`, include it in the date
      words that block splitting and match it before `weekend`. On a Sunday it gives today,
      otherwise the coming Saturday. The existing `@tg: implements:: [[openspec:quick-add-parsing#Dates]]`
      annotation covers it.
- [ ] 1.2 In `test/ui/quick-add-parsing.test.ts`, add a test per new scenario with
      `@tg: verifies:: [[openspec:quick-add-parsing#Dates#<Scenario>]]` above it, extend "Weekend on a
      Saturday" to the new Chinese words, and check that the Chinese keyword help lists them.
- [ ] 1.3 Update [[lat.md/task-lifecycle#Task lifecycle#Rescheduling]].
- [ ] 1.4 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace quick-add-parsing --gaps`, and close every gap they report for the new scenarios.
