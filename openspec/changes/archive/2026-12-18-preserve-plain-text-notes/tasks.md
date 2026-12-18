## 1. Read a task's note by the CommonMark list item rules

- [x] 1.1 In `src/store.ts`, read the task section so that lines indented to a task's content
      column, lazy continuation lines and nested non-task list items become note lines of that task,
      and other lines end all open tasks. Annotate it with
      `@tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]`.
- [x] 1.2 Skip fenced code blocks when looking for task lines, in the task section and in the
      preamble.
- [x] 1.3 Tests in `test/store.test.ts` and `test/ui/task-file-format.test.ts` for every scenario of
      "Subtasks and note lines" and "Task lines", annotated with `@tg: verifies::`.

## 2. Keep text outside tasks

- [x] 2.1 Store each run of lines that belongs to no task on the list with its position among the
      top-level tasks, and write it back there when the list is saved. Annotate the code with
      `@tg: implements:: [[openspec:task-file-format#Text outside tasks is kept]]`.
- [x] 2.2 Collapse runs of empty lines outside code blocks when a list is written. Annotate it with
      `@tg: implements:: [[openspec:task-file-format#Repeated empty lines are collapsed]]`.
- [x] 2.3 UI tests for every scenario of "Text outside tasks is kept", "Repeated empty lines are
      collapsed" and the changed "List file layout", including completing, moving, deleting and
      reordering tasks in the view.
- [x] 2.4 Run `npx vitest run` and `npm run build`. Both pass.

## 3. Check in Obsidian and document

- [x] 3.1 In a test vault, add indented text under a task and a paragraph after an empty line
      between two tasks, then complete a task in the plugin. Verify: the indented text is a `  > `
      note of its task and shows in the detail drawer, and the paragraph is unchanged.
- [x] 3.2 Describe in the "Pure Markdown Syntax" section of `README.md` which lines become notes
      and that other lines are kept. Verify: the Chinese section (简体中文) of `README.md` does not
      contradict it.
- [x] 3.3 Record the decisions in `lat.md/decisions.md` and update the Note concept in
      `lat.md/data-model.md`.
- [x] 3.4 Run `tg check`, `tg ontology check` and `tg trace task-file-format --gaps`; the new
      requirements have no gaps.
