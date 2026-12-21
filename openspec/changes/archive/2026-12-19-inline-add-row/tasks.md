## 1. The add row control

- [x] 1.1 Add a component for the row next to `src/view/SectionAdd.svelte`: the muted line at rest,
      the field with `SmartPreview`, the expand button and (on touch) the send button. Take the
      rules parked in `src/styles/unused/_quick-add-bar.scss` into a used partial where they fit.
      Verify: component tests for "Add task line" (no field at rest), "Opening the field" (click,
      one field at a time) and "Live preview in the field".
- [x] 1.2 Keys of the field: Enter and Ctrl/Cmd+Enter add, Shift+Enter and Ctrl/Cmd+Shift+Enter add
      as done, Alt+Enter hands over to the dialog, Escape discards and closes; all ignored while
      `isImeEvent`. Claim Ctrl/Cmd+Enter and Ctrl/Cmd+Shift+Enter through the view's scope while
      the field has focus. Verify: tests for "Adding a task", "Adding a task as done", "Leaving the
      field" and "Input method editors in the field".
- [x] 1.3 Share the context defaults of `openContextAddModal` with the row (list or date of the
      card, active tag, remembered list) and extend the notice with the date when the task lands on
      another day. Verify: tests for "Defaults from the card".
- [x] 1.4 List chip with the list suggestions for rows without a list; the picked list updates
      `lastAddList`. Verify: tests for "List chip".
- [x] 1.5 Give `AddTaskModal` an initial title and open it from the row with the text and defaults.
      Verify: tests for "Handing over to the dialog".

## 2. Boards

- [x] 2.1 Show the row in `ListBoard`, `SingleListBoard`, `DayBoard` and `WeekBoard` after the open
      tasks, and as a pinned footer of the list columns in `KanbanBoard`; hide it in collapsed
      cards and batch mode. Verify: the scenarios of "Add task line", also on a board with groups
      turned on and with an empty card.
- [x] 2.2 Keep focus and scroll after an add: the field is not remounted, the drawer stays closed,
      the field is scrolled into view. Verify: tests for "Focus and scroll after adding".
- [x] 2.3 Shift+`N` in `src/view/keyboard.ts`: open the field of the selected task's card, else of
      the first card with a line; name it in the line's tooltip. Verify: the scenarios added to
      main-view "Keyboard shortcuts".
- [x] 2.4 Phones: the line is always shown, the field scrolls above the keyboard, the keyboard's
      Enter adds and keeps the field open. Verify: "Add task line on phones" at 400 pixels width.
- [x] 2.5 English and Chinese texts for the line, the tooltips, the buttons and the notice with a
      date. Verify: `test/i18n.test.ts` passes.

## 3. Traceability and docs

- [x] 3.1 Annotate the code that implements each requirement of `inline-add-row` and the modified
      main-view "Keyboard shortcuts" with `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 3.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` above the test call.
- [x] 3.3 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their `motivated_by` edges and options, including the deferred options `add-line-on-hover`
      and `add-line-in-focused-card`.
- [x] 3.4 Add a section for the row to `lat.md/view.md` with `defines` edges to the new
      requirements, list `inline-add-row` in its `openspec:` frontmatter, and update
      "Creating a task", "Context defaults", "Keyboard", "Shortcut tooltips" and "Phone layout".
- [x] 3.5 Add `constrains` edges from "Input method editors", "Obsidian keymap runs first" and
      "Touch devices and small screens" to the requirements they bind.

## 4. Checks

- [x] 4.1 Run `npx vitest run` and `npm run build`. Both pass.
- [x] 4.2 In Obsidian for Linux: add several tasks in a row in a list section, a kanban column and
      a day card; add as done with Shift+Enter and Ctrl+Shift+Enter; Ctrl+Enter adds and runs no
      Obsidian command; Escape leaves the field without switching tabs; compose Chinese text with
      Enter. Measure switching to "All" with 500 open tasks before and after.
- [ ] 4.3 Ask the user to check the on-screen keyboard on a phone, which the test setup cannot show.
- [x] 4.4 Run `tg check`, `tg ontology check` and `tg trace inline-add-row --gaps` and close every
      gap they report.
