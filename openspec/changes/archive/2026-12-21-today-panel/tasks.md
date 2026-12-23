## 1. Row host

- [x] 1.1 Define the row host interface next to `src/view/context.svelte.ts` and make
      `QxViewContext` implement it with today's behavior. Verify: `npm run build` and the
      existing tests pass unchanged.
- [x] 1.2 Make `TaskRow`, `DayRows`, the task menu (`src/view/task/row.ts`), the drag helpers and
      `TaskDetail` take the host instead of the view context. Verify: the component tests of
      task-rows, planning-boards and task-detail pass unchanged.
- [x] 1.3 Move the day helpers the panel and the status bar need (tasks on a day, day order, day
      progress counts, narrowing by the chosen context) to functions over the store and settings.
      Verify: unit tests for the counts, including failed, shelved, overdue and context cases.
- [x] 1.4 Add plugin methods "open the Quiet Tasks view on a section" and "open the Today panel" as the
      single entry points for commands, the ribbon menu and the status bar item.

## 2. Details dialog

- [x] 2.1 Mount `TaskDetail` in an Obsidian modal with a host of its own; close on the close
      button, outside click and Escape after saving pending edits; claim Escape, Ctrl/Cmd+Enter and
      Ctrl/Cmd+Shift+Enter in the modal's scope. Verify: tests for every scenario of task-detail
      "Details dialog".
- [ ] 2.2 Full-screen layout with "‹ Back" on phones. Verify in real Obsidian at 400 pixels.

## 3. Today panel

- [x] 3.1 Register the view type "Today" with its icon and root component; command "Open Today
      panel"; first place in the right sidebar; reveal the existing one. Verify: tests for
      "Opening the Today panel".
- [x] 3.2 Right-click menu on the ribbon icon with "Open task panel" and "Open Today panel".
      Verify: scenarios "Ribbon menu" and "View and Today panel together" of main-view "Opening
      the view".
- [x] 3.3 Header with "Today only" / "3 days" / "7 days" (saved as the panel's own preference) and
      "Open My day"; day cards with date label, open count, collapsible later cards, group headers
      and the chosen context. Verify: tests for "Today panel content".
- [x] 3.4 Progress bar and done list on today's card, with their own expanded state. Verify: tests
      for "Today panel progress".
- [x] 3.5 Panel host for the rows: no batch mode, no dragging, tags and lists not clickable, shelf
      entry offered, select opens the details dialog; none of the main view's shortcuts. Verify:
      tests for "Task rows in the Today panel" and "Task details from the panel".
- [x] 3.6 "Add task" line on each expanded card with the list chip, without the main view's active
      filters and without Shift+`N`. Verify: tests for "Adding tasks in the Today panel".
- [x] 3.7 Redraw on the store's `update` and `day-change` events and on changed settings and
      language, keeping scroll and focus. Verify: tests for "Today panel stays up to date".
- [ ] 3.8 Styles for the panel at 250 to 400 pixels, light and dark. Verify in real Obsidian with
      screenshots in the right and the left sidebar.
- [ ] 3.9 Phones: opens in the right drawer, long-press menu, no swipe handling. Verify in real
      Obsidian with a phone-sized window; scenarios of "Today panel on phones".

## 4. Status bar item

- [x] 4.1 Add the item on the desktop when the setting is on; text from the count, the next timed
      task (title cut to 24 characters) and the overdue count; hidden without tasks; tooltip.
      Verify: unit tests for the text for every scenario of "Today's progress in the status bar",
      "Next timed task in the status bar" and "Overdue tasks in the status bar".
- [x] 4.2 Update on `update`, `day-change`, changed settings and language, and every minute.
      Verify: tests for "Status bar item stays up to date" with fake timers.
- [x] 4.3 Click, Enter and Space run the chosen action. Verify: tests for "Clicking the status bar
      item".

## 5. Settings

- [x] 5.1 Settings `statusBarProgress`, `statusBarClick` and the panel's day span with defaults and
      validation on load; group "Today panel and status bar" in the settings tab, disabled with a
      note on phones. Verify: tests for "Today panel and status bar settings".
- [x] 5.2 English and Chinese texts for the panel, the command, the ribbon menu, the status bar
      item and the settings. Verify: `test/i18n.test.ts` passes.

## 6. Main view in a narrow pane

- [x] 6.1 Make the phone rules of boards, task groups and the detail drawer apply on phone windows
      or when the view is at most 760 pixels wide, through the mixins in
      `src/styles/_breakpoints.scss`; keep dialogs on the window width. Verify: the added scenarios
      of mobile "Phone layout".
- [ ] 6.2 Check every section of the main view in real Obsidian at 320 pixels in the right sidebar
      of a 1400 pixel window, and at 1000 pixels in a tab (unchanged).

## 7. Traceability and docs

- [x] 7.1 Annotate the code that implements each requirement of `today-panel` and `status-bar`,
      task-detail "Details dialog", settings "Today panel and status bar settings" and the modified
      main-view "Opening the view" and mobile "Phone layout" with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 7.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test
      call.
- [x] 7.3 Record the decisions of `design.md` in `lat.md/decisions.md` as typed sections with
      their `motivated_by` edges, amend "One view with sections" and "Header and sidebar switch
      separately", and add the workspace-placement constraint to `lat.md/constraints.md` with its
      `constrains` edge.
- [x] 7.4 Add sections for the Today panel and the status bar item to `lat.md/view.md`, update
      "Phone layout", "Detail drawer", `lat.md/architecture.md` ("Plugin entry", "View") and
      `lat.md/settings.md`, and list `today-panel` and `status-bar` in the `openspec:` frontmatter
      of `view.md`.
- [x] 7.5 Run `tg check`, `tg ontology check`, `tg trace today-panel --gaps` and
      `tg trace status-bar --gaps` and close every gap they report.
