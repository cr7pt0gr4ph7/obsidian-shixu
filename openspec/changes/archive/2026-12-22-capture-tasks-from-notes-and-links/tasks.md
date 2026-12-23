Parts 2, 3 and 4 build on part 1 and can ship separately.

## 1. Source links and block ids

- [x] 1.1 Add the link type `source` to `src/links.ts`: icon Lucide `redo-2` flipped vertically
      (a bundled icon, see [[lat.md/decisions#Decisions#Bundled Lucide icons]]), tooltip "Source". Read
      `[source::…]`/`[来源::…]` and `↪️`/`↪` links in `src/store.ts` and write them before the `link`
      links. Add the "Source field" to the field names page next to the link field. Annotate with
      `@tg: implements:: [[openspec:task-links#Link types]]` and
      `@tg: implements:: [[openspec:task-links#Links in a task line]]`. Verify: tests in
      `test/links.test.ts` for every scenario of both requirements, each with
      `@tg: verifies:: [[openspec:task-links#<Requirement>#<Scenario>]]` above the `it(`.
- [x] 1.2 Let the block id writer used by `pin` also run when a task is created with "Replace selection
      with link". Annotate with `@tg: implements:: [[openspec:task-file-format#Block ids written on request]]`.
      Verify: tests for "Block id for a replaced selection" and "No block id without replacing", annotated
      with `@tg: verifies::`.

## 2. Add to Quiet Tasks and Add task about this note

- [x] 2.1 New module `src/capture.ts`: turn editor text into dialog values (list and quote markers,
      checkbox lines through `parseTaskLine`, dropped block ids, title and note from several lines) and
      detect "Several list items". Annotate with
      `@tg: implements:: [[openspec:task-capture#Text taken from the note]]`. Verify: tests in
      `test/capture.test.ts` for each scenario, annotated with `@tg: verifies::`.
- [x] 2.2 Build the source link: nearest heading above the selection, headings with `#^|[]` dropped,
      the shortest unambiguous link text from the list file (`metadataCache.fileToLinktext`), always a
      wikilink. Annotate with `@tg: implements:: [[openspec:task-capture#Source link]]`. Verify: tests for
      each scenario, annotated.
- [x] 2.3 Extend `AddTaskOptions` and `AddTask.svelte` with the title, note, fields and links to prefill,
      the source link row with its `x`, the "Replace selection with link" checkbox (bound to the setting)
      and the "Create as done" preset as the main button and Enter. Annotate the dialog with
      `@tg: implements:: [[openspec:new-task-dialog#Opening the dialog]]` (already there) and
      `@tg: implements:: [[openspec:task-capture#Replace selection with link]]`. Verify: component tests
      for the dialog scenarios, annotated.
- [x] 2.4 Register the command `capture-selection` (`editorCheckCallback`) and the `editor-menu` entry,
      and `capture-note` with the `file-menu` entry, in `src/main.ts`/`src/commands.ts`, all skipped for
      files in the task folder and the editor entry skipped in the reading view. Annotate with
      `@tg: implements:: [[openspec:task-capture#Add to Quiet Tasks]]`,
      `[[openspec:task-capture#Add task about this note]]`, `[[openspec:task-capture#Not offered in list files]]`,
      `[[openspec:commands#Commands and their ids]]` and `[[openspec:commands#Command availability]]`.
      Verify: tests in `test/commands.test.ts` for the ids and availability scenarios, annotated.
- [x] 2.5 Replace the selection after the task is written: one `editor.replaceRange` transaction with
      `[[<list link>#^<id>|<title>]]`, keeping a list item's indentation and marker and removing its
      checkbox. Verify: tests for "Replace a sentence", "Replace a checkbox line" and "Undo in the note",
      annotated.
- [x] 2.6 "Several list items": open the list picker titled "Add N tasks to list…", add all tasks in one
      undo step with source links, apply "Replace selection with link" per item, show the notice.
      Annotate with `@tg: implements:: [[openspec:task-capture#Several list items]]`. Verify: tests for
      each scenario, annotated.
- [x] 2.7 Add the English and Chinese texts ("Add to Quiet Tasks" / "添加到 Quiet Tasks", "Add task about this note" /
      "为此笔记新建事项", "Source" / "来源", the picker title, the notice). Verify: `test/i18n.test.ts` passes.
- [ ] 2.8 In Obsidian on the desktop and on a phone: capture a sentence, a checkbox line, a checked line
      and a list of three items, with and without "Replace selection with link"; capture from the file
      menu. Record whether the editor's long-press menu on mobile shows the entry, and annotate
      `[[openspec:task-capture#Capture on phones]]` with `{confidence: partial}` if it doesn't.

## 3. obsidian://quiet-tasks links

- [x] 3.1 Register `registerObsidianProtocolHandler("quiet-tasks", …)`, routing to the API's `open` and
      `addTask` code paths. Annotate with `@tg: implements:: [[openspec:obsidian-links#Link action]]`,
      `[[openspec:obsidian-links#Opening from a link]]` and `[[openspec:obsidian-links#Adding from a link]]`.
      Verify: tests in `test/uri.test.ts` for each scenario, annotated.
- [x] 3.2 Clean the `add`, `note` and `link` parameters. Annotate with
      `@tg: implements:: [[openspec:obsidian-links#Text from links]]`. Verify: tests for each scenario, annotated.
- [x] 3.3 Add without asking and the first-use confirmation, recording the answer in the settings.
      Annotate with `@tg: implements:: [[openspec:obsidian-links#Adding without asking]]` and
      `[[openspec:obsidian-links#First link that adds a task]]`. Verify: tests for each scenario, annotated.
- [ ] 3.4 In Obsidian: open the links from a browser bookmarklet on the desktop and from a phone
      shortcut, with the setting off, on and unanswered.

## 4. Settings

- [x] 4.1 Add the "Capture" group and the "Dialogs" entry and page (like "Field names") to
      `src/settings-view.ts`, and the answered dialogs to `QxSettings` with defaults that the first
      launch saves ([[lat.md/decisions#Decisions#Freeze defaults on first launch]]). Annotate with
      `@tg: implements:: [[openspec:settings#Capture settings]]`, `[[openspec:settings#Dialogs page]]` and
      `[[openspec:settings#General settings]]`. Verify: tests in `test/settings.test.ts` for each
      scenario, annotated.

## 5. Docs and checks

- [x] 5.1 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections: "Source link as a
      link type" (`- motivated_by:: [[decisions#Links among the subtasks]]`, rejected options as
      `<option outcome="rejected">`), "Source link to the nearest heading", "Block id for a replaced
      selection" (`- refines:: [[decisions#Block ids only on request]]`), "Several list items without a
      dialog", "Links ask before adding" and "One-time dialogs on their own page"; and the constraints
      "Obsidian URIs come from anywhere" and "Editor menu on phones" in `lat.md/constraints.md`, each
      with `- constrains:: [[openspec:obsidian-links#…]] {strength: must}` or the capture requirement it binds.
- [x] 5.2 Describe capture in `lat.md/task-lifecycle.md` under "Creating a task" and list `task-capture` and
      `obsidian-links` in its `openspec:` frontmatter; update `lat.md/data-model.md#Link` for the `source`
      type, `lat.md/view.md#Commands` for the two commands and `lat.md/settings.md#Settings` for the
      "Capture" group and the "Dialogs" page.
- [x] 5.3 Run `npx vitest run` and `npm run build`. Both pass.
- [x] 5.4 Run `tg check`, `tg ontology check`, `tg trace task-capture --gaps` and
      `tg trace obsidian-links --gaps`, and close every gap they report.
