## 0. Prerequisite

- [x] 0.1 `rename-section-keys` is implemented (the new code uses `all`, `matrix`, `unscheduled`,
      `recurring` and `memos`). If it is not merged yet, base the branch on it.

## 1. Shared actions

- [x] 1.1 Move the task menu's actions out of `src/view/task/row.ts` into functions that take the
      view context and a task id (complete or reopen, fail, move to a date, postpone a week, shelve,
      flags, delete, open in file, move to a list), and let the menu call them. No behavior change;
      the existing tests pass.
- [x] 1.2 Add the helper that answers "what do task commands act on": the selected task, the batch
      selection, or nothing; and one that saves the drawer's pending edits before an action.
- [x] 1.3 Add a batch form of "Postpone one week" next to the existing batch actions (one undo
      step, notice, batch mode ends).

## 2. Commands

- [x] 2.1 Add `src/commands.ts` with a table of the 25 new commands (id, translation key, scope:
      anywhere / view / task, an `available` check and a `run` function) and register them from
      `src/main.ts` with `callback` or `checkCallback`. Annotate with
      `@tg: implements:: [[openspec:commands#Commands and their ids]]` and
      `@tg: implements:: [[openspec:commands#Command availability]]`.
- [x] 2.2 "Open Unscheduled", "Open Recurring", "Open Memos" through `activate()`.
- [x] 2.3 "Search tasks": open the view, switch to "All" if the section has no search box, open the
      phone layout's search, focus and select the search box.
      `@tg: implements:: [[openspec:commands#Search tasks command]]`.
- [x] 2.4 "Copy weekly report" and "Copy monthly report": share the load-then-copy code with "Copy
      daily report". `@tg: implements:: [[openspec:commands#Report commands]]`.
- [x] 2.5 View commands, with their availability per section.
      `@tg: implements:: [[openspec:commands#View commands]]` and
      `@tg: implements:: [[openspec:commands#Section cycling]]`.
- [x] 2.6 Task commands for one selected task and for the batch selection.
      `@tg: implements:: [[openspec:commands#Selected task commands]]` and
      `@tg: implements:: [[openspec:commands#Task commands in batch mode]]`.
- [x] 2.7 The list picker as a `FuzzySuggestModal` in `src/view/modals/`; extend the `obsidian`
      test stub if it lacks the class. `@tg: implements:: [[openspec:commands#List picker]]`.
- [x] 2.8 Add the command names and the texts "Show sidebar" and the picker's placeholder to
      `src/locales/en.json` and `src/locales/zh.json`. Verify: `test/i18n.test.ts` passes.

## 3. Hidden sidebar

- [x] 3.1 Add the setting `sidebarHidden` (default off) to `src/settings.ts` and load it in
      `src/main.ts`; hide the sidebar and show the edge handle in `QxApp.svelte` and the styles;
      ignore the setting in the phone layout, where the command toggles `mobileNavOpen`.
      `@tg: implements:: [[openspec:sidebar#Hiding the sidebar]]`.

## 4. Tests

- [x] 4.1 Unit tests for the availability of every command (table-driven with `it.each`: section,
      selection, batch selection, undo state, number of lists).
- [x] 4.2 One test per scenario of `commands`, of `sidebar` "Hiding the sidebar" and the new
      scenario of `main-view` "Opening the view", each annotated with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test
      call. Scenarios that need Obsidian itself ("No default hotkeys", "A bound hotkey survives an
      update", "View command in a note") are checked in 6.1 and get a test of the registration
      data (ids, no `hotkeys` field).
- [x] 4.3 A test that fails when a command id is removed or renamed (the list of ids as a fixture).
- [x] 4.4 Run `npx vitest run` and `npm run build`. Both pass.

## 5. Documentation

- [x] 5.1 README: list the commands under "Keyboard Shortcuts" (English and Chinese parts) and say
      that hotkeys are set in Obsidian's Hotkeys settings.
- [x] 5.2 lat.md: add a section "Commands" to `lat.md/view.md` (or a new `commands.md`) with
      `- defines::` edges to the requirements of `commands`, and list `commands` in the file's
      `openspec:` frontmatter; update [[architecture#Architecture#Plugin entry]],
      [[view#The Quiet Tasks view#Keyboard]] and the sidebar section.
- [x] 5.3 Record the decisions in `lat.md/decisions.md` (`type: Decision`): "Commands are available
      only where they act" (motivated_by [[constraints#Obsidian keymap runs first]]), "Fixed keys
      stay next to commands", "Task commands act on the batch selection", "Stable command ids with
      prefixes", "Sidebar hidden only by command". Record "Hotkeys are stored by command id" in
      `lat.md/constraints.md` (`type: Constraint`, source: Obsidian) with
      `- constrains:: [[openspec:commands#Commands and their ids]] {strength: must}`.

## 6. Check in Obsidian

- [x] 6.1 In real Obsidian (see `docs/agents/testing-in-obsidian.md`): bind hotkeys to three task
      commands and two view commands; check them with real key presses in the view, in the
      drawer's note field and in a note (nothing happens there); check the palette's contents
      with and without a selected task and in batch mode; check that `N`, `/`, Space, arrows,
      Ctrl+Z and Escape still work; check "Toggle sidebar" in the desktop and phone layouts.
- [x] 6.2 Run `tg check`, `tg ontology check` and `tg trace commands --gaps`, `tg trace main-view
      --gaps` and `tg trace sidebar --gaps` and close every gap they report.
