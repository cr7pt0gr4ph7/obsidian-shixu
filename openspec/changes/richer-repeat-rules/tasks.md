## 1. Rules, next dates and auto-postpone

- [ ] 1.1 Add `rrule` (`^2.8.1`, as the Tasks plugin) to the dependencies, keeping the lockfile on
      `registry.npmjs.org`. Wrap it in `src/parser/dates.ts`: read a rule with the Tasks plugin's
      pre-processing (character check, `when done`, plus `until YYYY-MM-DD` and Shixu's
      `every N weekdays`), write it as `toText()` plus `when done`, and base `canonicalRepeat`,
      `humanRepeat` and `nextOccurrence` on the parsed rule. Hand dates to `rrule` as UTC midnights.
      Verify: unit tests for recurrence "Standard repeat rules" and task-file-format "Repeat rule
      syntax", and `npm run build` (bundle size before and after in the commit message).
- [ ] 1.2 Compute next dates with `after()` from the reference date, with the Tasks plugin's
      step-back for plain months and years, hours and minutes ignored, Shixu's `every N weekdays`,
      rolled past today; roll custom rules past today too. Run the tests in a time zone east and one
      west of UTC (`TZ=Asia/Shanghai`, `TZ=America/Los_Angeles`). Verify: unit tests for every scenario of
      recurrence "Next occurrence date", "Weekly repeat on several weekdays" and "Monthly repeat on a
      day".
- [ ] 1.3 Count rules ending in `when done` from the completion date (also a date picked with
      "Completed on…"). Verify: tests for recurrence "Repeat from completion" and task-detail
      "Completing on another day", scenario "Rule counting from completion".
- [ ] 1.4 Leave open tasks with a repeat rule that does not end in `when done` out of
      `applyAutoPostpone` in `src/store.ts`. Verify: tests for the new scenarios of task-operations
      "Automatic postponing of overdue tasks"; the next-date tests in `test/ui/recurrence.test.ts`
      pass with auto-postpone on; remove the entry "Overdue repeating tasks get their next date counted
      from today" from `bugs-to-fix.md` and the comments on those tests.
- [ ] 1.5 Localized rule names in English and Chinese, built from the parsed rule (weekday and month
      lists, ordinals and `n-th last`, days of the month, intervals, `when done`). Verify: tests for
      recurrence "Human-readable rule names".

## 2. File format

- [ ] 2.1 Read and write `[repeatLeft::N]` and `[skipped::yes]` in the task line
      reader and writer, in the order of task-file-format "Writing task lines". Verify: tests for
      "Status and field attributes" and "Writing task lines".
- [ ] 2.2 Make the two fields configurable with their English and Chinese built-in names, initial
      names and inputs on the "Field names" page. Verify: tests for task-file-format "Configurable
      field names" and settings "Markdown field settings" and "Initial field names".

## 3. Series end and skipping

- [ ] 3.1 In `spawnNextRepeatIfNeeded`, stop at the end of a series (`until` applied by Shixu on
      dates; `[repeatLeft::N]`, or N from `for N times` when the field is missing) and count
      `[repeatLeft::N]` down; strip `until` and `for` before handing the rule to `rrule`. Verify: tests for recurrence "End of a series" and task-operations "Next
      occurrence of repeating tasks".
- [ ] 3.2 Add a store action that skips an occurrence (one undo step) and a batch skip; reopening a
      skipped task removes the mark. Verify: tests for task-operations "Skipping an occurrence",
      "Batch actions" and "Completing, failing and reopening".
- [ ] 3.3 Leave skipped occurrences out of counts, day progress, statistics, streaks, the heatmap,
      reports and the Recurring board counts; show "Skipped <date>" in rows. Verify: tests for
      task-operations "Skipped occurrences in counts", task-rows "Meta of completed tasks" and
      recurring-board "Recurring board", scenario "Skipped occurrences are not counted".
- [ ] 3.4 "Skip this occurrence" in the task menu, as a drawer button next to the repeat selector and
      "Skip" in the batch bar, with English and Chinese texts. Verify: tests for task-rows "Task
      menu", task-detail "Dates, time and repeat" and task-operations "Batch actions".

## 4. Picking a rule

- [ ] 4.1 A shared repeat selector component with the date-derived options, the extra option for
      other rules and the "Count from completion" checkbox; use it in `TaskDetail.svelte` and
      `AddTask.svelte` (which today only accepts its six fixed rules). Verify: component tests for
      recurrence "Repeat selector" and new-task-dialog "Dialog fields".
- [ ] 4.2 The "Custom repeat" editor (popover on the desktop, a sheet on phones) with weekday buttons,
      the monthly choice, "Count from completion", "Ends" and the preview. Verify: component tests for
      recurrence "Custom repeat editor"; check it in real Obsidian on the desktop and at a width below
      760 px (see `docs/agents/testing-in-obsidian.md` on `claude/agent-guide`).
- [ ] 4.3 Rows show the end of a series. Verify: tests for task-rows "Row meta information".
- [ ] 4.4 Columns by period on the Recurring board. Verify: tests for recurring-board "Recurring
      board".

## 5. Quick add

- [ ] 5.1 `every monday` / `每周一` write `every week on <weekday>`. Verify: the updated tests for
      quick-add-parsing "Weekly repeat on a weekday".
- [ ] 5.2 Several weekdays, days of the month and of the year, `when done` / `完成后`, `until` / `直到` and `N times` /
      `共N次` in `parseSmartInput`, with the keyword help examples, keeping nearby forms (`每周`,
      `每2周`, `每周末`, `下周一`, `月底`, `工作日志`, dates after `until` without a rule) working. Verify:
      tests for quick-add-parsing "Repeat on several weekdays", "Repeat on a day of the month",
      "Repeat on a day of the year", "Repeat from completion words" and "Series end words", plus the existing quick-add tests.
- [ ] 5.3 The live preview chips show the new rules and the end of a series. Verify: a test in the
      new-task-dialog tests.

## 6. Traceability and docs

- [ ] 6.1 Annotate the code that implements each requirement with
      `// @tg: implements:: [[openspec:<capability>#<Requirement>]]` above the function, class or
      file: recurrence "Standard repeat rules", "Next occurrence date", "Human-readable rule names",
      "Weekly repeat on several weekdays", "Monthly repeat on a day", "Repeat from completion", "End of
      a series", "Repeat selector", "Custom repeat editor"; task-file-format "Repeat rule syntax",
      "Status and field attributes", "Writing task lines", "Configurable field names";
      quick-add-parsing "Weekly repeat on a weekday", "Repeat on several weekdays", "Repeat on a day of
      the month", "Repeat on a day of the year", "Repeat from completion words", "Series end words"; task-operations "Completing,
      failing and reopening", "Next occurrence of repeating tasks", "Automatic postponing of overdue
      tasks", "Batch actions", "Skipping an occurrence", "Skipped occurrences in counts"; task-rows
      "Row meta information", "Meta of completed tasks", "Task menu"; task-detail "Dates, time and
      repeat", "Completing on another day"; new-task-dialog "Dialog fields"; recurring-board
      "Recurring board"; settings "Markdown field settings", "Initial field names". Use
      `{confidence: partial}` where code covers only part of a requirement (e.g. counting code
      spread over several boards).
- [ ] 6.2 Annotate the test that proves each scenario of this change with
      `// @tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the
      test call. Update the test of recurrence "Standard repeat rules", scenario "Options in the
      dialog", which now expects "Custom…" as well.
- [ ] 6.3 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with typed
      edges: "Rules read and computed with rrule, as in the Tasks plugin" (`motivated_by::
      [[constraints#Tasks plugin task format]]` and the new constraint below), "Repeating tasks stay out of auto-postpone" (`motivated_by:: [[decisions#Auto-postpone
      overdue tasks]] {note: "narrows it"}` and `motivated_by:: [[data-model#Task dates#Overdue task]]`), "Next dates: the first match after the reference date", "End of a series in the
      rule", "A skipped occurrence leaves a closed line" (`motivated_by:: [[decisions#Next
      occurrence as a new copy]]`), "Presets from the task's date, details in an editor" and "Columns
      by period on the Recurring board", each with its rejected `<option>`s. Add a `<consequence>` to
      "Auto-postpone overdue tasks" like the one in "Shelving keeps the date". Add the constraint
      "Tasks plugin recurrence grammar" to `lat.md/constraints.md` with `constrains::` edges to
      [[openspec:recurrence#Standard repeat rules]], [[openspec:recurrence#Next occurrence date]]
      and [[openspec:task-file-format#Repeat rule syntax]] {strength: must}. Use only edge names
      `tg ontology` lists.
- [ ] 6.4 Update the lat.md sections that explain the capabilities: [[data-model#Repeat rule]] and
      its "Next occurrence" (understood rules, series end, skipped occurrence),
      [[data-model#Task status]], [[data-model#Field names]], [[task-lifecycle#Closing and reopening]]
      (skipping), [[task-lifecycle#Rescheduling#Auto-postpone]] (replace the `-contradicts` edge to
      `[[openspec:recurrence#Next occurrence date]]` and the paragraph about it),
      [[task-lifecycle#Creating a task#Quick add]], and the Recurring board, task row and detail drawer
      sections of `lat.md/view.md`. The capabilities are already listed in the files' `openspec:`
      frontmatter.
- [ ] 6.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace <capability> --gaps` for recurrence, task-file-format, quick-add-parsing,
      task-operations, task-rows, task-detail, new-task-dialog, recurring-board and settings, and
      close every gap they report.
