## 1. Template folder and files

- [x] 1.1 Verify the placeholder forms of Obsidian's core Templates plugin (`{{date}}`,
      `{{date:FORMAT}}`, `{{time}}`, `{{title}}`, any offsets) and correct design.md and the specs
      if they differ.
- [x] 1.2 Settings `templateFolder` and the two subfolder names with initial values
      (`[[openspec:settings#Initial template folder]]`); "Template folder" input after "Goal
      folder" (`[[openspec:settings#Template folder setting]]`).
- [x] 1.3 Exclude the template folder from lists, memos and goals, and the task folder from
      templates (`[[openspec:task-lists#Template files are not lists]]`).
- [x] 1.4 Read templates from the vault on demand: names, kinds, first task of a task template
      (`[[openspec:templates#Template files]]`, `[[openspec:templates#Task templates hold one
      task]]`).

## 2. Placeholders

- [x] 2.1 Placeholder module: parse and write date placeholders after date markers, replace text
      placeholders, compute the template's day (`[[openspec:templates#Date placeholders]]`,
      `[[openspec:templates#Text placeholders]]`, `[[openspec:templates#The template's day]]`).
- [x] 2.2 Instantiate a template task tree: open, no completion, block id, postponed count or
      order, created date as for a new task (`[[openspec:templates#Tasks made from a template]]`).
- [x] 2.3 Test that quick-add parsing leaves `{{…}}` in a title untouched.

## 3. Task templates

- [x] 3.1 "Save as template…" in the task menu with the name prompt
      (`[[openspec:templates#Saving a task as a template]]`, `[[openspec:task-rows#Task menu]]`).
- [x] 3.2 Template suggestions on `/` (`[[openspec:templates#Template suggestions]]`).
- [x] 3.3 "New task" dialog: `/` in the title, "Template" button, filling fields and subtasks,
      carried subtask data, creation (`[[openspec:new-task-dialog#Templates in the dialog]]`).
- [x] 3.4 "Add task" field: `/` adds the template's task at once
      (`[[openspec:inline-add-row#Templates in the field]]`).
- [x] 3.5 Commands "New task from template…" and "Open template…"
      (`[[openspec:commands#New task from template command]]`, `[[openspec:templates#Opening a
      template]]`, `[[openspec:commands#Commands and their ids]]`).

## 4. List templates

- [x] 4.1 "Save as template…" in the list menu (`[[openspec:templates#Saving a list as a
      template]]`, `[[openspec:task-lists#List menu]]`).
- [x] 4.2 "Template" selector and "Start" date in the name prompts of the sidebar `+` and the
      kanban "New list" column; create the list file from the template, with its appearance
      (`[[openspec:templates#New list from a template]]`, `[[openspec:task-lists#Duplicate and new
      list files]]`).

## 5. Annotations, tests and docs

- [x] 5.1 Annotate the code of every requirement above with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 5.2 One test per scenario, each annotated
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]`.
- [x] 5.3 Locale strings in English and Chinese.
- [x] 5.4 lat.md: a "Template" concept in `data-model.md` with `defines::` edges; the decisions of
      design.md as `Decision` sections in `decisions.md` with `motivated_by::` edges and the
      `-contradicts::` edge to `[[constraints#Tasks plugin task format]]`; `constrains::` edges
      from the constraints named in design.md; update `task-lifecycle.md`, `settings.md` and
      `view.md`, and list `templates` in the `openspec:` frontmatter of the files that explain it.

## 6. Verify

- [x] 6.1 `npx vitest run` and `npm run build` pass.
- [x] 6.2 In Obsidian: save a task and a list as templates, edit a template by hand, create a task
      from it in the dialog, with `/` in an "Add task" field and by command, create a list from a
      template; repeat the pickers at phone width.
- [x] 6.3 `tg check`, `tg ontology check` and `tg trace <capability> --gaps` for `templates`,
      `new-task-dialog`, `inline-add-row`, `task-lists`, `task-rows`, `settings` and `commands`;
      close every gap.
