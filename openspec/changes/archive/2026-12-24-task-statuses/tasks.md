## 1. Statuses in the store

- [x] 1.1 Add helpers for the questions the code asks of a status (`isOpen`, `isCompleted`, `isFailed`, `statusTypeOf`) in `packages/plugin/src/store.ts` and use them in every place that compares `status` with `" "`, `"x"` or `"-"`; no change of behavior, all tests pass.
- [x] 1.2 Add the status list to the settings (`packages/plugin/src/settings`), with the seven default statuses, their translated labels and validation of IDs and boxes.
- [x] 1.3 Read any single-character box in `TASK_LINE_RE` / `parseTaskLine`, keep the box on the task and write it back in `serializeTask`; unknown boxes round-trip.
- [x] 1.4 Type-based rules: counts as open, Other never overdue and not auto-postponed, Non-task lines kept in place and left out of boards and counts.
- [x] 1.5 `TaskStore.setStatus` for any status: dates, next occurrence, undo step; the circle's click sets the first Completed or Open status.
- [x] 1.6 The sort mode "Priority first" by status type.

## 2. View

- [x] 2.1 The circle shows the status symbol (icon name or sanitized SVG) or the character of an unknown box.
- [x] 2.2 The status menu on hold, long press and right-click of the circle; "Status" in the task menu, the drawer and the batch bar.
- [x] 2.3 The quick filters "In progress" and "Waiting".
- [x] 2.4 The drawer's "Waiting for" row, the batch details and "Answer received" set the status.
- [x] 2.5 "Working on" and "Waiting" in the daily and weekly reports.

## 3. Settings and API

- [x] 3.1 The page "Task statuses" and its row below "Field names"; add, change, reorder, delete; loading SVG from a file.
- [x] 3.2 Plugin API version 2: `status` as ID, `statusType`, `setStatus` with an ID, the `status` and `statusType` query filters; update `docs/` for the API.
- [x] 3.3 English and Chinese texts.

## 4. Specs, docs and tests

- [x] 4.1 Annotate the code that implements each requirement with `// @tg: implements:: [[openspec:<capability>#<Requirement>]]` (task-statuses, task-file-format "Task lines", task-operations "Completing, failing and reopening", list-boards "Quick filters", plugin-api, waiting-for, statistics-and-reports).
- [x] 4.2 A test per scenario, annotated with `// @tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test call.
- [ ] 4.3 Check in Obsidian: hold and long press on the circle, the status menu on a phone-sized window, SVG symbols in the light and dark theme.
- [x] 4.4 Record the design's decisions in `lat.md/decisions.md` as typed sections with `motivated_by` and `constrains` edges, with the rejected names and boxes as `<option outcome="rejected">`.
- [x] 4.5 Update `lat.md/data-model.md` ("Task status"), `task-lifecycle.md`, `view.md` and `settings.md`, and list `task-statuses` in the `openspec:` frontmatter of the file that explains it.
- [x] 4.6 Update the README (statuses, the API change).
- [x] 4.7 Run `tg check`, `tg ontology check` and `tg trace task-statuses --gaps` and close every gap they report.
