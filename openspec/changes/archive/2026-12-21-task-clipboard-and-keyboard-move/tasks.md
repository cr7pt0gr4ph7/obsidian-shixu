## 1. Moving with the keyboard

- [x] 1.1 `TaskStore`: move a block of top-level tasks before or after a task of a list, and a
      block within a day (`[order::n]`), each as one undo step; let an undo step be extended by the
      next move of the same tasks. Verify: store tests and file-change fixtures for a single move,
      a block with a gap, a move to another list and "Undo of keyboard moves".
- [x] 1.2 `src/view/keyboard.ts`: Alt+↑/↓ for the selected task in list boards and day cards,
      through the same switch to "Manual" as a drop, with the notice "Sort mode: Manual"; `↑`/`↓`
      only without Alt; ignore input method keys and text fields. Claim Alt+↑/↓ in the view's
      scope. Verify: the scenarios of "Moving tasks with the keyboard" and the new scenario of
      main-view "Keyboard shortcuts".
- [x] 1.3 Card edges: on a fresh press (`repeat` false) move to the neighbouring day card, list
      section, kanban column or "Unscheduled" group, expand a collapsed card, keep the task selected
      and in view. Verify: the scenarios of "Keyboard moves across cards".
- [x] 1.4 Subtasks among their siblings on every board. Verify: "Keyboard moves of subtasks".
- [x] 1.5 Batch selection as a block, batch mode kept, notice for a selection over several cards.
      Verify: "Keyboard moves of a batch selection".
- [x] 1.6 The notice on boards without a manual order. Verify: scenario "Board without manual order".
- [x] 1.7 "Matrix": Alt+↑/↓ move the selected task, or each task of the batch selection, one
      quadrant per fresh key press, with the notice of a drop and inside the same undo step as a
      run of moves. Verify: matrix-board "Changing priority with the keyboard".

## 2. Clipboard

- [x] 2.1 The clipboard text: a form of `serializeTask` without block id, postponed counter, order
      and created date, top-level tasks not indented. Verify: tests for "Clipboard text of tasks".
- [x] 2.2 A clipboard module next to `src/view/task/batchSelect.ts`: copy and cut of the selected
      task or the batch selection, the pending cut (ids and the written text) in the view context,
      ending it on copy, paste, a changed clipboard, a task that is gone and when the view closes.
      Verify: "Copying tasks" and "Cutting tasks".
- [x] 2.3 Listen for `copy`, `cut` and `paste` on the view; leave them to the browser in text
      fields and while text is selected. Verify: "Browser clipboard keys kept".
- [x] 2.4 Dim cut rows with a class on the row. Verify: scenario "Cut marks the row"; measure "All"
      with 500 open tasks before and after. (Not measured: the row reads one `SvelteSet.has` and gets
      no listener.)
- [x] 2.5 Paste target and position: from the selected task's card or the context defaults; date,
      list or priority as a drop sets them, in "Schedule" the shown day and the selected task's hour
      slot; after the selected task, as a sibling of a selected
      subtask, or at the end. Verify: "Paste target" and "Paste position".
- [x] 2.6 `TaskStore`: paste a pending cut as one move over all lists it touches, and paste parsed
      task lines as new tasks, each as one undo step. Verify: "Pasting cut tasks", "Pasting copied
      tasks" and file-change fixtures for both.
- [x] 2.7 Recognize task lines from outside (every top-level line has a checkbox), drop block ids,
      notice for other text. Offer the check to the change for pasting many tasks as the place where
      its preview takes over. Verify: "Pasting task lines from outside".
- [x] 2.8 Escape cancels a pending cut before it leaves batch mode. Verify: the new scenario of
      main-view "Escape key".

## 3. Controls and texts

- [x] 3.1 Task menu: "Move up", "Move down", "Cut", "Copy", "Paste", with key names in the desktop
      app. Verify: the scenarios of task-rows "Task menu".
- [x] 3.2 Batch bar: "Cut" and "Copy" buttons with shortcut tooltips; "Cut" and "Copy" in the menu
      of a batch selection; "Paste" in the menus of lists, day cards, the days of "My month" and
      quadrants, with a new `⋯` button on the latter three, and in the phone's `⋯` menu, read with the asynchronous clipboard API; the failure notices. Verify:
      "Clipboard controls", "Clipboard failures", task-rows "Task menu of a batch selection" and
      main-view "Menu buttons for context menus"; check the day card header in the narrowest column
      of "My week".
- [x] 3.3 English and Chinese texts for the entries, tooltips and notices; add the new keys to the
      settings' help text. Verify: `test/i18n.test.ts` passes.
- [x] 3.4 Export move up, move down, cut, copy and paste so that the change for hotkey commands can
      register them, without default hotkeys.
- [x] 3.5 Register them as the commands `task-move-up`, `task-move-down`, `task-cut`, `task-copy` and
      `view-paste` (the change for hotkey commands was merged first). Verify: the scenarios of
      commands "Clipboard and keyboard move commands" and the command id fixture.

## 4. Traceability and docs

- [x] 4.1 Annotate the code that implements each requirement of `task-clipboard`, the five new
      requirements of `task-operations`, matrix-board "Changing priority with the keyboard", and
      the modified task-rows "Task menu" and "Task menu of a batch selection" and main-view
      "Keyboard shortcuts", "Escape key" and "Menu buttons for context menus" with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 4.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` above the test call.
- [x] 4.3 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their `motivated_by` edges, options and consequences, including the deferred
      option `copy-reset-to-open`; update "Menu button for every context menu", which lists day
      cards and quadrants as headers without a `⋯` button.
- [x] 4.4 Add the constraint "System clipboard access" to `lat.md/constraints.md` with its source
      and `constrains` edges to "Clipboard failures" and "Clipboard controls"; add `constrains`
      edges from "Obsidian keymap runs first", "Input method editors", "Touch devices and small
      screens" and "Vault files change outside the plugin" to the requirements they bind.
- [x] 4.5 Add a section for the clipboard to `lat.md/task-lifecycle.md` with `defines` edges to the
      requirements of `task-clipboard`, list `task-clipboard` in the file's `openspec:` frontmatter,
      and update "Moving and reordering", "Batch actions", "Undo", "Keyboard", "Shortcut tooltips",
      "Task row", "Menu button", "Matrix" and "Phone layout".

## 5. Checks

- [x] 5.1 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 5.2 In Obsidian for Linux: move a task with Alt+↑/↓ in a list, a day and across days, also
      with Alt+↑ bound to "Move line up"; change the quadrant with Alt+↑/↓ in "Matrix";
      cut, copy and paste between "All", "My day", "Matrix" and an hour slot of "Schedule";
      copy a task into a note and task lines from a note onto a board; copy text selected in the
      drawer; compose Chinese text while a task is selected.
- [ ] 5.3 Ask the user to check "Cut", "Copy", "Paste", "Move up" and "Move down" from the menus on
      an iPhone and an Android device, and Cmd+X/C/V on macOS, which the test setup cannot show.
- [x] 5.4 Run `tg check`, `tg ontology check` and `tg trace task-clipboard --gaps` (also for
      `task-operations`, `task-rows`, `main-view` and `matrix-board`) and close every gap they report.
