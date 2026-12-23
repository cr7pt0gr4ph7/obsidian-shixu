## 1. Store

- [x] 1.1 `TaskStore.duplicateTasks(ids)`: for each task (skipping a subtask whose ancestor is in
      `ids` too) insert an open copy right after it, keeping and dropping attributes as in
      "Duplicating tasks"; text blocks between top-level tasks stay where they are; one undo step
      over all affected lists; returns the number of copies. Annotate with
      `@tg: implements:: [[openspec:task-operations#Duplicating tasks]]`.
- [x] 1.2 Tests, one per scenario of "Duplicating tasks" and for "Batch duplicate", each
      annotated `@tg: verifies:: [[openspec:task-operations#Duplicating tasks#<Scenario>]]` (UI tests in
      `test/ui/task-operations.test.ts`, which run the store through the view).
- [x] 1.3 A test that after an outside edit of the file the original of two identical twins keeps
      its id (design.md, "Identical twins and task identity").

## 2. View

- [x] 2.1 "Duplicate" (icon `copy`) in the task menu after "Move to list", also when there is only
      one list; notice "Task duplicated". Update the `@tg: implements::` annotation of
      `openTaskMenu` for `[[openspec:task-rows#Task menu]]`.
- [x] 2.2 "Duplicate" in the menu of a batch selection
      (`[[openspec:task-rows#Task menu of a batch selection]]`) and as a button in the batch bar
      before "Delete" (`[[openspec:task-operations#Batch actions]]`); notice "Duplicated N tasks",
      batch mode stays on.
- [x] 2.5 Command "Duplicate selected task" (`task-duplicate`) for the selected task and the ticked
      tasks, in the task command table of `src/commands.ts`.
- [x] 2.3 Locale strings in English and Chinese: "Duplicate", "Task duplicated",
      "Duplicated N tasks" (singular and plural), undo label.
- [x] 2.4 Menu and batch tests for the new scenarios of "Task menu", "Task menu of a batch
      selection" and "Batch actions", each annotated with `@tg: verifies::`.

## 3. Docs

- [x] 3.1 lat.md: a "Duplicating a task" section in `task-lifecycle.md` with `defines::` edges to
      the requirement; update "Batch actions", "Task menu of a selection" and `view.md` "Task row".
- [x] 3.2 lat.md `decisions.md`: record "A duplicate is the same task, open again" as a `Decision`
      with its rejected options and `motivated_by::` edges; add a note on identical twins to "Task
      identity from content" and on duplicated repeating tasks to "Next occurrence as a new copy".

## 4. Verify

- [x] 4.1 `npx vitest run` and `npm run build` pass.
- [x] 4.2 In Obsidian 1.15.1: duplicate a task with subtasks from the menu and a selection from a
      row's menu. Subtasks, the batch bar and undo are covered by the jsdom UI tests.
- [x] 4.3 `tg check`, `tg ontology check` and `tg trace task-operations --gaps` /
      `tg trace task-rows --gaps`; close every gap.
