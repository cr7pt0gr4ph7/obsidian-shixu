## 1. Model and file format

- [x] 1.1 Check in Dataview's source whether its `due` shorthand reads `🗓️` with U+FE0F; settle the written form
- [x] 1.2 Add `deadline` to the task model; read `🗓` / `🗓️` and write it after the date
- [x] 1.3 Read `📅` beside `⏳` as the deadline when `⏳` is selected and no `🗓️` is present
- [x] 1.4 Annotate with `@tg: implements::` for [[openspec:task-file-format#Deadline attribute]], [[openspec:task-file-format#Selectable date emoji]], [[openspec:task-file-format#Writing task lines]], [[openspec:task-file-format#Date attributes in a task line]]; tests with `@tg: verifies::` for each scenario

## 2. Placement, counts and rules

- [x] 2.1 One helper for "the day a task is planned by" (date, else deadline of a deadline-only task); use it in boards, sorting, filters, counts, statistics and reports ([[openspec:task-operations#Deadline-only tasks]], [[openspec:planning-boards#Tasks on a day]])
- [x] 2.2 Exclude deadline-only tasks from "Unscheduled", its count and the matrix's "No date" ([[openspec:unscheduled-board#Unscheduled board]], [[openspec:matrix-board#Dated and undated filter]], [[openspec:sidebar#Section counts]])
- [x] 2.3 Auto-postpone, "Postpone all overdue" and all reschedule actions leave the deadline; a reschedule gives a deadline-only task a date ([[openspec:task-operations#Deadlines are never moved by rescheduling]], [[openspec:task-operations#Planning a deadline-only task]])
- [x] 2.4 Passed deadlines count as overdue ([[openspec:task-operations#Overdue by deadline]])
- [x] 2.5 Next occurrence keeps the distance; deadline-only repeats ([[openspec:task-operations#Deadline of the next occurrence]])
- [x] 2.6 `@tg: implements::` annotations for 2.1–2.5 and tests with `@tg: verifies::` for each scenario

## 3. View

- [x] 3.1 Deadline mark in rows, with warning and overdue states ([[openspec:task-rows#Deadline mark]])
- [x] 3.2 "Deadline" input in the drawer; "Clear" and quick date buttons ([[openspec:task-detail#Deadline input]])
- [x] 3.3 "Deadline" input in the "New task" dialog ([[openspec:new-task-dialog#Deadline in the dialog]])
- [x] 3.4 Toggle "Show deadline-only tasks" in "Unscheduled", saved as a view preference
- [x] 3.5 English and Chinese texts; `@tg:` annotations and component tests for each scenario

## 4. Quick add

- [x] 4.1 Deadline keywords in English, Chinese and German; preview chip; keyword help ([[openspec:quick-add-parsing#Deadlines]])
- [x] 4.2 Fixtures and tests with `@tg: verifies::` for each scenario

## 5. Settings

- [x] 5.1 "Warn before a deadline" and the "Date emoji" description ([[openspec:settings#Deadline warning setting]], [[openspec:settings#Date emoji hint for deadlines]]); annotations and tests

## 6. Docs and checks

- [x] 6.1 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with `motivated_by` edges, and the Tasks plugin case as an `<exception>` in [[lat.md/constraints#Constraints#Tasks plugin task format]] with a `-contradicts::` edge from the decision
- [x] 6.2 Update `lat.md/data-model.md` ("Task dates", "Overdue task", "Postponed counter"), `lat.md/task-lifecycle.md` ("Rescheduling", "Auto-postpone", "Context defaults"), `lat.md/settings.md` and `lat.md/view.md`; keep their `openspec:` frontmatter complete
- [x] 6.3 Check the change in real Obsidian (date inputs, drops on days and hour slots)
- [x] 6.4 Run `npm test`, `npm run build`, `tg check`, `tg ontology check` and `tg trace <capability> --gaps` for each touched capability; close every gap
