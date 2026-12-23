## 1. Deleted tasks file

- [x] 1.1 Add the settings `keepDeletedTasks` (`7`, `30`, `90`, `forever`, `off`; default `30`) and
      `deletedTasksFile` (default empty) in `packages/plugin/src/settings/index.ts`, with initial values for older
      installations. Verify: a test in `packages/plugin/test/settings/index.test.ts` for "Older installation".
- [x] 1.2 Add a module that parses and writes the deleted tasks file: entries (time, list, parent,
      lines), text that is no entry kept in place, fence length. Verify: tests for the scenarios of
      [[openspec:recently-deleted#Deleted tasks file]] and "Other text is kept".
- [x] 1.3 Resolve the file's path (setting, else `deleted-tasks.md` in `manifest.dir`), read and
      write it through `app.vault.adapter`, creating folder and file on the first write. Verify:
      tests with the fake vault for "Default location", "File in the vault" and "New file".
- [x] 1.4 Exclude the file from `listFiles` and from the memos. Verify: tests for "Deleted tasks
      file in the task folder" and "Deleted tasks file in the memo folder".

## 2. Keeping, restoring and removing

- [x] 2.1 Make `remove` and `batchDelete` add entries before saving the lists, unless keeping is
      off; warn in the notice if the file cannot be written. Verify: tests for the scenarios of
      [[openspec:recently-deleted#Keeping deleted tasks]].
- [x] 2.2 Hide expired entries when reading and drop them when writing. Verify: tests with a fixed
      "now" for the scenarios of [[openspec:recently-deleted#Retention period]].
- [x] 2.3 Add `restoreDeleted(entry, listName?)`: original list or a new one, subtask under its
      parent by title, one undo step. Verify: tests for
      [[openspec:recently-deleted#Restoring a deleted task]].
- [x] 2.4 Add "Delete forever" and "Empty" to the store. Verify: tests for
      [[openspec:recently-deleted#Removing deleted tasks for good]].
- [x] 2.5 Let an undo step carry the entries it added or removed, and apply them on undo. Verify:
      tests for [[openspec:recently-deleted#Undoing deletions and restores]].

## 3. View and settings

- [x] 3.1 Add the section "Recently deleted": rows by day, buttons, menu with "Restore to list",
      search, empty message. Verify: component tests for
      [[openspec:recently-deleted#Recently deleted section]].
- [x] 3.2 Add the sidebar entry with its badge, the header ("Empty", search box only) and the
      phone `⋯` menu; leave the section out of "Default view". Verify: component tests for the
      new scenarios of `main-view`, `sidebar` and `mobile`.
- [x] 3.3 Add the settings section "History" with both settings and the description of the default
      file. Verify: tests for [[openspec:settings#History settings]].
- [x] 3.4 Add the English and Chinese texts ("∞" / "永久"). Verify: the locale test finds no
      missing key.
- [x] 3.5 Run `npx vitest run` and `npm run build`. Both pass.

## 4. Check in Obsidian

- [ ] 4.1 In a test vault delete a task with a note and subtasks, restart Obsidian and restore it.
      Verify: the list file holds the task as before, at the end of the list.
- [ ] 4.2 Set "Deleted tasks file" to a path in the task folder, delete a task, edit the file in
      the editor. Verify: the file is not a list, and the section shows the edit.
- [ ] 4.3 Check the section, the row buttons and the `⋯` menu at 400 pixels width.

## 5. Traceability and docs

- [x] 5.1 Annotate the code that implements each requirement listed in the proposal with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 5.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` above the test call.
- [x] 5.3 Record the design's decisions in `lat.md/decisions.md` as `Decision` sections with
      `motivated_by` edges, amend "Plain Markdown as the only data store", and add the
      constraint on the plugin folder to `lat.md/constraints.md` with `constrains` edges to
      [[openspec:recently-deleted#Deleted tasks file]] and [[openspec:settings#History settings]].
- [x] 5.4 Explain the capability in `lat.md` (deleted tasks file in `data-model.md`, deleting and
      undo in `task-lifecycle.md`, the section in `view.md`, the settings in `settings.md`) and add
      `recently-deleted` to the `openspec:` frontmatter of those files.
- [x] 5.5 Describe "Recently deleted" and its two settings in `README.md`.
- [x] 5.6 Run `tg check`, `tg ontology check` and `tg trace recently-deleted --gaps` and close
      every gap they report.
