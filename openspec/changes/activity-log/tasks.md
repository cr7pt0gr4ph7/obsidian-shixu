## 1. Log file

- [x] 1.1 Add the settings `keepActivityLog` (default `30`) and `activityLogFile` (default empty)
      with initial values for older installations. Verify: a test in `packages/plugin/test/settings/index.test.ts`.
- [x] 1.2 Add a codec for the log file: days, entries, nested task lines, fields, escaping of
      titles, text that is no entry kept in place. Verify: tests for the scenarios of
      [[openspec:activity-log#Activity log file]], and a round trip of titles with `"` and `]`.
- [x] 1.3 Share the path, read, write, exclusion and expiry code with the deleted tasks file.
      Verify: tests for "Default location", "Log file in the task folder" and
      [[openspec:activity-log#Log retention]] with a fixed "now".

## 2. Logging and reverting

- [x] 2.1 Let every caller of `pushUndo` pass a structured description of its change and append it
      to the log; derive the undo label from it. Verify: the existing undo label tests still pass,
      and tests for "Completing a task" and "Batch action".
- [x] 2.2 Log automatic postponing, list creation, renaming and deletion, undo, restoring and
      removing deleted tasks. Verify: tests for the remaining scenarios of
      [[openspec:activity-log#Logging changes]].
- [x] 2.3 Add `revertEntry`: find each task by list and title, check its current value, apply the
      previous one, push one undo step, log the revert, return the counts. Verify: tests for
      [[openspec:activity-log#Reverting a logged change]].
- [x] 2.4 Add the dialog for reverting automatic postponing. Verify: tests for
      [[openspec:activity-log#Reverting automatic postponing]].
- [x] 2.5 Log the undoable changes that were left out (plugin API, timeline and batch drops, keyboard
      moves, paste, blockers, waiting, links, goals, focus time, "Fit my day"). Verify: tests for
      "Every undoable change" and "Run of keyboard moves", and the check in `packages/plugin/test/features/history/history.test.ts`.

## 3. View and settings

- [x] 3.1 Add the section "Activity": days, entries, expandable groups, search, empty message,
      "Revert" buttons, opening a task. Verify: component tests for
      [[openspec:activity-log#Activity section]] and
      [[openspec:activity-log#Opening a task from the log]].
- [x] 3.2 Add the sidebar entry, the header with "Clear log" and the phone `⋯` entry. Verify:
      component tests for [[openspec:activity-log#Clearing the log]] and the new scenarios of
      `main-view` and `sidebar`.
- [x] 3.3 Add both settings to "History". Verify: tests for the changed scenarios of
      [[openspec:settings#History settings]].
- [x] 3.4 Add the English and Chinese texts for every kind of entry. Verify: the locale test finds
      no missing key.
- [x] 3.5 Run `npx vitest run` and `npm run build`. Both pass.

## 4. Check in Obsidian

- [ ] 4.1 In a test vault with overdue tasks open the view, restart Obsidian, revert the
      auto-postpone entry. Verify: the setting is off and the tasks have their old dates.
- [ ] 4.2 Move twelve tasks with a batch action, restart, revert. Verify: the list files.
- [ ] 4.3 Measure completing a task with a log of 5,000 entries (see `docs/agents/performance.md`).

## 5. Traceability and docs

- [x] 5.1 Annotate the code that implements each requirement listed in the proposal with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 5.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` above the test call.
- [x] 5.3 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with
      `motivated_by` edges and the `-contradicts` edge to "Undo by file snapshots", and add
      `constrains` edges from the plugin folder constraint to
      [[openspec:activity-log#Activity log file]].
- [x] 5.4 Explain the capability in `lat.md` (the log in `data-model.md`, logging and revert in
      `task-lifecycle.md`, the section in `view.md`, the settings in `settings.md`) and add
      `activity-log` to the `openspec:` frontmatter of those files.
- [x] 5.5 Describe "Activity" and its settings in `README.md`.
- [x] 5.6 Run `tg check`, `tg ontology check` and `tg trace activity-log --gaps` and close every
      gap they report.
