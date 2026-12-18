## 1. Keep unknown lines as notes

- [x] 1.1 In `parseMarkdown` (`src/store.ts`), add each non-empty line that is neither a task line
      nor a `>` line to the note of the most recently read task, without leading whitespace, instead
      of dropping it. Verify: a new test in `test/store.test.ts` reads `- [ ] Parent\n    first note
      line\n    - [ ] Child` as the scenario "Indented plain text is a note" describes.
- [x] 1.2 Keep a `>` line after an empty line as a note of the task above instead of dropping it.
      Verify: a test reads `- [ ] a\n\n> later\n- [ ] b` and finds the note `later` on `a`.
- [x] 1.3 Add round-trip tests: `serializeTasks(parseMarkdown(md))` for the scenarios "Paragraph
      between tasks" and "Horizontal rule between tasks" contains every non-empty input line's
      text. Extend "horizontal rules are not tasks" to check the notes and keep its title checks.
- [x] 1.4 Run `npx vitest run` and `npm run build`. Both pass.

## 2. Check in Obsidian and document

- [ ] 2.1 In a test vault, add indented text and a paragraph between two tasks of a list, then
      complete a task in the plugin. Verify: the file still contains both texts as `  > ` notes,
      and the detail drawer shows them as notes. (Not run in real Obsidian; covered by the UI tests
      in `test/ui/task-file-format.test.ts`, "Paragraph between tasks" and "Notes shown in the
      detail drawer".)
- [x] 2.2 Describe in the "Pure Markdown Syntax" section of `README.md` that other lines of the task
      section are kept as notes of the task above. Verify: the Chinese section (简体中文) of
      `README.md` does not contradict it.
