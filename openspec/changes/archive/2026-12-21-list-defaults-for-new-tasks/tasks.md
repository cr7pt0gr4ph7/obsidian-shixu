## 1. Settings

- [x] 1.1 Add the settings `listDefaultDateField` and `listDefaultTagsField` (defaults
      `default-date` and `default-tags`) to `src/settings.ts`, `LIST_PROPERTY_KEYS` and the initial
      values for settings that lack them. Verify: a test loads settings without them and gets the
      defaults.
- [x] 1.2 Add the two inputs to "Markdown settings" in `src/settings-view.ts`, reject a name equal to
      any other list property name, include them in "Reset to defaults", and extend the description
      of "Store list appearance in frontmatter" in both locale files. Verify: tests for the
      scenarios of "List property names" and "Markdown field settings".

## 2. Read and write the defaults in the frontmatter

- [x] 2.1 Add helpers in `src/store.ts` that read a list's default date (`today`, `tomorrow`,
      `in N days`, weekday names; case-insensitive) and default tags (list or text, `#` optional,
      invalid tags skipped), a function that resolves a default date to a calendar date for a given
      "today", and `TaskStore` methods that return both for a list whatever the appearance toggle
      says. Verify: tests for every scenario of "List defaults in the frontmatter".
- [x] 2.2 Write and remove a default together with its continuation lines (with
      `replaceFrontmatterProp`, which the goals of a list brought along). Verify: tests for "Block list is replaced" and "Removing a default",
      and that all other lines stay byte for byte (also with CRLF).
- [x] 2.3 Replace `setListAppearance` by one save operation that takes only the changed values
      (color, icon, default date, default tags): appearance goes to the file or the settings by the
      toggle, defaults always to the file, one list save and one undo-free write as today. Tags that
      YAML would not read back as the same text are written in double quotes. Verify: tests for the
      scenarios of "Writing the list defaults" and "Writing the list appearance", including
      "Automatic color is not written" and "Apply without changes".

## 3. List dialog

- [x] 3.1 Add the section "New tasks" to `src/view/modals/ListAppearance.svelte`: date pills with
      an extra pill for another valid value, and a tags input with `TagSuggest`; pass only changed
      values to the store on "Apply". Add the texts to `en.json` and `zh.json`. Verify: component
      tests for the scenarios of "List defaults in the list dialog" and "List appearance dialog".

## 4. New tasks

- [x] 4.1 In `src/view/modals/AddTask.svelte`, fill in the chosen list's defaults when the dialog
      opens and when the list changes, remembering which date and tags came from a list; pass a
      "no date from the context" marker for "Unscheduled" from `openContextAddModal`. Verify:
      component tests for the scenarios of "List defaults in the dialog" and the new scenarios of
      "Presets from the context".
- [x] 4.2 In `addTask`, apply the list's defaults to a top-level task unless the caller says it
      already did (the dialog) and honor a "no date" context; combine tags ignoring case. Verify:
      tests for the new scenarios of "Adding a task" and for every scenario of "List defaults apply
      to new top-level tasks only".
- [x] 4.3 Add a file-change fixture in `test/file-changes/fixtures/` for a task added to a list
      with defaults and a block-style `default-tags` list. Verify: the frontmatter is unchanged.

## 5. Trace and document

- [x] 5.1 Annotate the implementing code with `@tg: implements:: [[openspec:<capability>#<Requirement>]]`
      for: task-lists "List defaults in the frontmatter", "Writing the list defaults", "List
      defaults in the list dialog", "List appearance dialog", "Writing the list appearance";
      settings "Markdown field settings", "List property names", "Storing the list appearance";
      task-file-format "List file layout"; new-task-dialog "Presets from the context", "List
      defaults in the dialog"; task-operations "Adding a task", "List defaults apply to new
      top-level tasks only".
- [x] 5.2 Annotate each test with `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`
      directly above its test call, one per scenario added or changed by this change.
- [x] 5.3 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with typed
      edges: "List defaults in the frontmatter" (`motivated_by` [[decisions#Plain Markdown as the
      only data store]], `refines` [[decisions#List appearance in the frontmatter]], options for
      the rejected alternatives), "Apply writes only changed list properties" and "List defaults
      act once at creation". Add `constrains` edges from [[constraints#Obsidian tag syntax]] to
      task-lists "List defaults in the frontmatter". Use only edge names `tg ontology` lists.
- [x] 5.4 Update `lat.md/`: a new section "List defaults" under [[data-model#List]];
      [[data-model#List#List appearance]], [[data-model#List#List file]],
      [[task-lifecycle#Creating a task#Context defaults]], [[settings#Settings#List property names]]
      and [[settings#Settings#Storing the list appearance]], each with `defines` edges to the
      requirements above. The files' `openspec:` frontmatter already lists the capabilities.
- [x] 5.5 Describe the two properties and their values in `README.md` next to `icon` and `color`.
- [ ] 5.6 In a test vault in Obsidian, set defaults in the dialog, edit them in the Properties
      editor (block-style list), create tasks from a list, a day card and "Unscheduled", and switch
      the list in the "New task" dialog. Verify: files and fields match the scenarios.
- [x] 5.7 Run `npm test`, `npm run build`, `tg check`, `tg ontology check` and
      `tg trace <capability> --gaps` for the five capabilities, and close every gap they report.
