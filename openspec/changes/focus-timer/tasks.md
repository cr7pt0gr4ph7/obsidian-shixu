The groups are steps that can be merged one by one. Group 1 is useful alone (times entered by hand)
and is what time blocks in "Schedule" will build on.

## 1. Time fields

- [ ] 1.1 Add `estimate` and `spent` (minutes) to `TaskNode`; parse and format durations in a pure
      module (`1h30m`, `90m`, `1.5h`, `1h 30m`, `1:30`, `90`, pomodoros for input only). Verify:
      unit tests for task-file-format "Time fields".
- [ ] 1.2 Read and write the fields in `parseTaskLine` and `serializeTask`, after `[order::N]` and
      before the completion date. Verify: the scenario added to "Writing task lines" and a round
      trip of a canonical line.
- [ ] 1.3 Add both names to `FieldNames`, the built-in sets, `NAMED_FIELDS`, the initial settings
      and the "Field names" page. Verify: the modified "Configurable field names", "Markdown field
      settings" and "Initial field names", and that "Completing partly saved field names" fills in
      the two names for settings saved before this change.
- [ ] 1.4 Show time in the row meta with the subtask sums and the highlight. Verify: task-rows "Time
      on rows"; measure switching to "All" with 500 open tasks before and after.
- [ ] 1.5 "Time" row in the drawer with the "Estimate" and "Spent" inputs, saved on leaving, with
      the notice for invalid input and the total with subtasks. Verify: task-detail "Time in the
      drawer".
- [ ] 1.6 Next occurrence keeps the estimate and drops the spent time. Verify: task-operations "Time
      fields when tasks are copied or moved".
- [ ] 1.7 Planned time in the day card headers of "My day" and "My week". Verify: planning-boards
      "Planned time of a day".

## 2. Timer

- [ ] 2.1 Timer service owned by the plugin: state (task reference, mode, start, pauses, phase,
      day's count), one-second tick, start, pause, resume, stop, switch, with an injectable clock.
      Verify: unit tests for "Timer modes", "One timer at a time" and "Pausing and stopping".
- [ ] 2.2 Keep the state in device-local storage (`App.saveLocalStorage`) and restore it on load.
      Verify: "Timer kept per device", with a fake storage and a restart of the service.
- [ ] 2.3 Add spent time in the store: read the list file again, find the task (block id, else list,
      title, date, created date), add the minutes, save as one undo step. Follow the task through
      the store's own operations. Verify: "Recording spent time" and "Finding the focused task".
- [ ] 2.4 Completing, failing and deleting the focused task. Verify: "Closing or deleting the
      focused task".
- [ ] 2.5 End of a countdown: notice, generated sound, system notification on desktop. Verify: "End
      of a countdown" with stubbed audio and notification.
- [ ] 2.6 Breaks: short and long, automatic start or "Start break", "Skip break", the day's count,
      "Start focus on last task". Verify: "Breaks".
- [ ] 2.7 Detect a missed end (end time passed at load, or a gap between ticks) and the "While you
      were away" modal for countdowns and stopwatches. Verify: "Return after a missed end".

## 3. Timer in the interface

- [ ] 3.1 Status bar item with its click and context menu, and the setting that hides it. Verify:
      "Status bar item". Build it so that the today panel can later use the same item.
- [ ] 3.2 Commands "Start focus on selected task", "Pause or resume focus", "Stop focus" and "Start
      focus on last task". Verify: "Starting focus" (command scenario), "Pausing and stopping"
      (commands while idle) and "Timer outside the view".
- [ ] 3.3 "Start focus" and "Stop focus" in the task menu. Verify: the modified task-rows "Task
      menu".
- [ ] 3.4 Header chip, and the bar and `⋯` entries on phones. Verify: main-view "Focus chip in the
      header" and mobile "Focus timer on phones" at 400 pixels width.
- [ ] 3.5 Row marker from the context, without per-row timers or listeners. Verify: task-rows "Focus
      marker on rows"; measure switching to "All" with 500 open tasks while a session runs.
- [ ] 3.6 Focus controls in the drawer's "Time" row. Verify: task-detail "Focus controls in the
      drawer".
- [ ] 3.7 Key `F` in `src/view/keyboard.ts`, named in the tooltips of the focus buttons. Verify: the
      scenarios added to main-view "Keyboard shortcuts", and that `F` is ignored during a
      composition.
- [ ] 3.8 "Focus" group in the settings as setting definitions, with range checks. Verify: settings
      "Focus settings".
- [ ] 3.9 English and Chinese texts for all of the above. Verify: `test/i18n.test.ts` passes.

## 4. Focus log, statistics and reports

- [ ] 4.1 "Focus log file" setting with its initial value, and the file left out of list discovery.
      Verify: settings "Focus log file setting" and task-lists "Focus log file is not a list".
- [ ] 4.2 Append a line per session; read the log leniently; re-read it when the file changes.
      Verify: focus-timer "Focus log".
- [ ] 4.3 "Focused time" card, computed in `src/stats.ts` apart from its markup. Verify:
      statistics-and-reports "Focused time in statistics".
- [ ] 4.4 Focused time in the three reports. Verify: statistics-and-reports "Focused time in
      reports", and that the existing report scenarios still pass unchanged.

## 5. Traceability and docs

- [ ] 5.1 Annotate the code that implements each added or modified requirement with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`, with `{confidence: partial}` where
      a requirement is implemented in several places.
- [ ] 5.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` above the test call.
- [ ] 5.3 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their options and `motivated_by` edges, and amend "Plain Markdown as the only data store" to
      name the device-local timer state.
- [ ] 5.4 Record the two constraints of `design.md` in `lat.md/constraints.md` as `Constraint`
      sections with their sources and `constrains` edges to the requirements they bind, and add
      `constrains` edges from "Vault files change outside the plugin", "Inline field syntax" and
      "Touch devices and small screens" to the new requirements.
- [ ] 5.5 Add sections for the focus session, the time fields and the focus log to
      `lat.md/data-model.md` and for the timer service to `lat.md/architecture.md`, with `defines`
      edges; list `focus-timer` in the `openspec:` frontmatter; update the sections named under
      Impact in `proposal.md`.

## 6. Checks

- [ ] 6.1 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 6.2 In Obsidian for Linux: start, pause, stop and switch sessions; let a countdown end with
      the view closed and with the window in the background; restart Obsidian during a countdown,
      after its end and during a stopwatch; edit the list file in the Markdown editor while a
      session runs; check the status bar item and that `F` does not reach Obsidian's keymap.
- [ ] 6.3 Check with Dataview installed how `[spent::1h30m]` is read (see the open question in
      `design.md`).
- [ ] 6.4 Ask the user to check on a phone what the test setup cannot show: locking the screen
      during a countdown, the bar below the header and the sound.
- [ ] 6.5 Run `tg check`, `tg ontology check` and `tg trace focus-timer --gaps` and close every gap
      they report.
