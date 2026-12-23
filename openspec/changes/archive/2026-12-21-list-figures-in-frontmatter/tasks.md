## 1. Figures and writing

- [x] 1.1 Add the setting `listFiguresInFrontmatter` (default `false`) in `src/settings.ts`.
      Verify: a test in `test/settings.test.ts` loads settings without it and gets `false`.
- [x] 1.2 Add a pure function in `src/store.ts` that computes the five figures of a list from its
      top-level tasks and returns them as `[name, value]` pairs in the fixed order. Verify: tests
      for the scenarios "Figures of a list", "Empty list", "Overdue date is kept" and "Shelved task
      has no part in the next due date". Annotate with
      `@tg: implements:: [[openspec:list-figures#List figures]]`.
- [x] 1.3 Make `formatListFile` set the figures with `setFrontmatterProps` while the setting is on.
      Verify: file change fixtures for "Completing a task", "File without frontmatter", "Other
      properties and the user's order are kept", "Hand-edited figure is overwritten", "Setting off"
      and task-file-format "Frontmatter with list figures"; a test saves a list twice and compares
      the bytes. Annotate with `@tg: implements:: [[openspec:list-figures#Writing the list figures]]`.
- [x] 1.4 Add store tests with a fake vault that count writes for "Tasks edited outside the plugin",
      "Date changes", "Automatic postponing carries the figures", "Change arriving from another
      device", "Hand-edited figure is not read" and "Undo restores the figures". No production
      code should be needed; fix what fails.

## 2. All lists, setting and commands

- [x] 2.1 Add `updateAllListFigures()` and `removeAllListFigures()` to `TaskStore`: edit the figure
      lines in each list's `source`, drop an emptied frontmatter block on removal, skip unchanged
      files, mark own writes, update `frontmatter` and `source`, return the number of files
      written, and push no undo step. Add a helper that removes top-level frontmatter lines by
      name. Verify: tests for "Task lines stay as written", "Nothing to update", "Turn off and
      remove" and task-operations "Updating all lists is not a step". Annotate with
      `@tg: implements:: [[openspec:list-figures#Figures in all lists]]`.
- [x] 2.2 Add the toggle, its description and the three buttons right after "Store list appearance in
      frontmatter" (before "Set creation date on new tasks") in "Markdown fields" in
      `src/settings-view.ts`, with the confirmation dialogs on switching ("Write now" / "Later",
      "Remove" / "Keep", skipped when no file has a figure) and the notices. Keep "Reset to
      defaults" away from the toggle. Verify: tests for the settings scenarios "Off by default",
      "Buttons while off", "Independent of the appearance toggle" and "Turning on asks before
      writing", and for "Turn on and write now", "Turn on, later" and "Turn off and keep". Annotate
      with `@tg: implements:: [[openspec:settings#List figures setting]]`.
- [x] 2.3 Add the commands "Update list figures" and "Create list dashboard" in `src/main.ts` with
      `checkCallback`, so they are offered only while the setting is on. Verify: a test for
      "Command hidden while off".
- [x] 2.4 Add all texts to `src/locales/en.json` and `src/locales/zh.json` (toggle: "Write list
      figures to frontmatter" / 「将清单统计写入 frontmatter」). Verify: the locale tests pass.

## 3. Dashboard

- [x] 3.1 Add a function that builds the text of the base file for a task folder and interface
      language (filter on the folder and `file.ext == "md"`, formula `overdue`, display names, the
      views "Lists" and "Active"). Verify: a test parses the result as YAML and checks the filter,
      the formula and both views.
- [x] 3.2 Implement "Create list dashboard": `TextPromptModal` prefilled with
      `<task folder>/Lists.base`, append `.base`, create missing folders, never overwrite, open the
      file. Verify: tests for "Create the dashboard", "Existing file is kept", "Another path" and
      "Base file is not a list". Annotate with
      `@tg: implements:: [[openspec:list-figures#List dashboard]]`.

## 4. Check in Obsidian and document

- [ ] 4.1 (Not done: no real Obsidian in the cloud container; the jsdom UI tests cover the rest.) In a test vault with Bases enabled (see `docs/agents/testing-in-obsidian.md`): turn the
      toggle on, write to all lists, complete a task, create the dashboard. Verify: the properties
      show as numbers and dates in Obsidian's property view, the table and cards show the lists,
      "Overdue" is ticked for a list with a past date ("Overdue without a file change"), and the
      cards are sorted by next due date if Bases supports it.
- [ ] 4.2 (Not done, see 4.1.) In the same vault, type in a list file in the editor for a while and check that the
      plugin does not write the file; then undo a task change in the view and check the file.
- [x] 4.3 Describe the figures, the setting, hand edits, sync conflicts, the dashboard (Obsidian
      1.9 or later with Bases) and a Dataview example (`TABLE tasks-open, tasks-progress,
      tasks-next-due FROM "<task folder>"`) in `README.md`.

## 5. Traceability and lat.md

- [x] 5.1 Annotate each test with `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`
      directly above the test call, one per scenario of this change.
- [x] 5.2 Record the decision "Computed list figures in the frontmatter" in `lat.md/decisions.md`
      (`type: Decision`) with the rejected options of `design.md` as `<option>` elements, its
      consequences, and the edges `motivated_by:: [[constraints#Vault files change outside the
      plugin]]`, `motivated_by:: [[decisions#Plain Markdown as the only data store]]`,
      `motivated_by:: [[decisions#List appearance in the frontmatter]]` and
      `motivated_by:: [[decisions#Undo by file snapshots]]`.
      Record the exception for the confirmed bulk actions on "Settings never rewrite list files".
- [x] 5.3 Add `constrains:: [[openspec:list-figures#Writing the list figures]] {strength: must}` to
      "Vault files change outside the plugin" in `lat.md/constraints.md`.
- [x] 5.4 Update `lat.md/settings.md` (new subsection for the toggle, `defines::` the requirement),
      `lat.md/architecture.md` (task store, list file codec), `lat.md/task-lifecycle.md` (undo
      scope) and `lat.md/testing.md` (fixtures), and list `list-figures` in the `openspec:`
      frontmatter of the file that explains it.
- [x] 5.5 Run `npx vitest run`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace list-figures --gaps`; close every gap they report.
