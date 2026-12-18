## 1. Next and coming weekend in quick add

- [x] 1.1 Add the keyword keys `nextWeekend` (`next weekend`; `下周末`, `下个周末`) and
      `comingWeekend` (`coming weekend`) to the dates group in `src/parser/quickAdd.ts`, include them
      in the date words that block splitting, and match them before `weekend`. `nextWeekend` uses
      the `next saturday` rule, `comingWeekend` the next Saturday after today.
- [x] 1.2 Annotate the date detection with `@tg: implements:: [[openspec:quick-add-parsing#Dates]]`.
- [x] 1.3 In `test/ui/quick-add-parsing.test.ts`, add a test per new scenario with
      `@tg: verifies:: [[openspec:quick-add-parsing#Dates#<Scenario>]]` above it. Check that the
      English and Chinese keyword help list the new words.
- [x] 1.4 Update [[lat.md/task-lifecycle#Task lifecycle#Rescheduling]].
- [x] 1.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace quick-add-parsing --gaps`, and close every gap they report.
