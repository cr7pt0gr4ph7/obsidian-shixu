## 1. Placement rule and settings

- [x] 1.1 Add a pure function (no Obsidian imports) that takes the tasks to place with their
      lengths, the busy intervals, the working periods, the break, the earliest start and the
      user's moves, and returns a start per task and the tasks that did not fit. Annotate it with
      `@tg: implements:: [[openspec:planning-boards#Timetable placement rule]]`. Verify: one test
      per scenario of "Timetable placement rule" that needs no board ("A day around a fixed task",
      "Not before now", "Another day starts with the working hours", "Whole tasks only", "Break
      after a fixed task", "Day is full"), each annotated with `@tg: verifies::` for its scenario.
- [x] 1.2 Add the settings `workingHours`, `defaultTaskMinutes` and `breakMinutes` with their
      defaults and a parser for working hours (`src/settings.ts`). Verify: tests for the scenarios
      "Invalid working hours", "Empty means default" and "Length out of range".
- [x] 1.3 Add the section "Day planning" to the settings tab as setting definitions, with English
      and Chinese texts. Annotate with `@tg: implements:: [[openspec:settings#Day planning
      settings]]`. Verify: tests for "Day planning section", "Change the working hours" and
      "Settings do not touch files".

## 2. The marker in list files

- [x] 2.1 Add `proposed` to the task model, the line parser and the line writer in `src/store.ts`,
      written after shelved and only with a time. Annotate with `@tg: implements::
      [[openspec:task-file-format#Proposed time marker]]`. Verify: tests for its four scenarios and
      for "Proposed field under a configured name".
- [x] 2.2 Add the proposed field name (`proposed` / `建议`) to the field-name settings: defaults,
      validation, completion of partly saved names, the "Field names" page and its reset. Verify:
      tests for "Settings saved before the proposed field", "New vault uses the interface language"
      and "Field inputs".
- [x] 2.3 Remove the time and the marker wherever a task's date changes (reschedule, batch
      reschedule, drawer date edit, drops on days, auto-postpone), and remove only the marker when
      a time is set by hand or by a drop on an hour slot. Annotate with `@tg: implements::
      [[openspec:task-operations#Proposed times belong to their day]]`. Verify: tests for its six
      scenarios and for "Proposed time is dropped" and "Chosen time is kept" of "Automatic
      postponing of overdue tasks".
- [x] 2.4 Leave a proposed time out of the next occurrence of a repeating task. Verify: a test for
      "Proposed time not copied".

## 3. Button, preview and Apply (first usable step)

- [x] 3.1 Add a store operation that applies a set of proposed times and clears proposed times
      without a block, with one undo entry and the notice. Annotate with `@tg: implements::
      [[openspec:task-operations#Applying a proposed timetable]]`. Verify: tests for its four
      scenarios.
- [x] 3.2 In `src/view/boards/ScheduleBoard.svelte`, add the button with its three labels and
      disabled states, collect the tasks to place and the fixed tasks, and call the placement
      function. Annotate with `@tg: implements:: [[openspec:planning-boards#Fit my day button]]`.
      Verify: tests for the scenarios of "Fit my day button" and for "Manual order decides",
      "Tasks left out", "Last day of a multi-day task", "Hidden fixed task stays busy", "Completed
      timed task is not busy" and "Re-fit keeps chosen times".
- [x] 3.3 Show the preview: dashed blocks in the hour rows, the bar with "Apply" and "Discard", `✕`
      on each block, recomputing when the lists change, closing when the day or section changes.
      Annotate with `@tg: implements:: [[openspec:planning-boards#Timetable preview]]`. Verify:
      tests for the scenarios of "Timetable preview" and for "Remove a block".
- [x] 3.4 Show events with a proposed time with a dashed outline and tooltip. Annotate with
      `@tg: implements:: [[openspec:planning-boards#Events with a proposed time]]`. Verify: tests
      for its two scenarios.
- [x] 3.5 Add the styles for blocks and the bar; check the bar at a width of 360 pixels. Verify: a
      screenshot of the preview at 360 and at 1200 pixels shows no clipped button.

## 4. Adjusting, "Did not fit" and phones (second step)

- [x] 4.1 Add the block menu ("Earlier", "Later", "Morning", "Afternoon", "Not today"), opened by
      its menu button and by a tap on touch devices, and dragging a block to an hour row with a
      mouse. Annotate with `@tg: implements:: [[openspec:planning-boards#Adjusting the timetable
      preview]]`. Verify: tests for its scenarios.
- [x] 4.2 Add the "Did not fit" list with "Move to tomorrow", using the existing batch reschedule.
      Annotate with `@tg: implements:: [[openspec:planning-boards#Tasks that did not fit]]`.
      Verify: tests for its four scenarios.
- [x] 4.3 Add the button to the mobile `⋯` menu in "Schedule". Verify: tests for "Fit my day from
      the menu" and "Fit my day unavailable".

## 5. Docs and checks

- [x] 5.1 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections
      ("Proposed times are marked in the task line", "A proposed time belongs to its day", "The
      sort mode steers the timetable", "First fit for the timetable") with `motivated_by` edges to
      the decisions and constraints named there, and a `consequence` on "Auto-postpone overdue
      tasks" that it removes proposed times outside the undo history.
- [x] 5.2 Add `constrains` edges from [[constraints#Touch devices and small screens]] to
      `[[openspec:planning-boards#Adjusting the timetable preview]]` and from
      [[constraints#Vault files change outside the plugin]] to
      `[[openspec:planning-boards#Timetable preview]]`.
- [x] 5.3 Update the lat.md sections that explain the capabilities: "Planning boards" and "Phone
      layout" in `lat.md/view.md`, "Rescheduling", "Auto-postpone" and "Undo" in
      `lat.md/task-lifecycle.md`, "Task dates" in `lat.md/data-model.md` (a concept section
      "Proposed time") and "Settings" in `lat.md/settings.md`, each with `defines` edges to the new
      requirements; check that each file lists its capability under `openspec:` in the frontmatter.
- [x] 5.4 Describe "Fit my day", the working hours and the `[proposed::yes]` field in `README.md`,
      including that older plugin versions show the field as title text.
- [x] 5.5 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 5.6 In a test vault on a desktop and a phone: fit a day, move and remove blocks, apply, undo,
      and open the vault the next day. Verify: the files look as in the scenarios and yesterday's
      proposed times are gone after auto-postpone.
      Not done yet: the scenarios are covered by the jsdom UI tests, and the preview was checked in
      Chromium at 360 and 1200 pixels, but not in the real Obsidian app.
- [x] 5.7 Run `tg check`, `tg ontology check` and `tg trace planning-boards --gaps` (and the same
      for `task-operations`, `task-file-format`, `settings` and `mobile`) and close every gap they
      report.
