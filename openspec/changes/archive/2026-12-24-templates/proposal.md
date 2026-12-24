## Why

A checklist the user needs now and then (packing for a trip, publishing a release, onboarding a
colleague, a weekly review) has to be rebuilt by hand with all its subtasks, and a new list always
starts empty. Only repeating tasks copy themselves, and they are tied to a rhythm.

## What Changes

- **Templates are Markdown files** in the list file format, in a new "Template folder" (default
  `Projects/Templates`) with two subfolders: `Tasks` for task templates and `Lists` for list
  templates. They are edited, renamed and deleted like any note and sync with the vault.
- **Files in the template folder are never lists**, memos or goals, so template tasks stay out of
  boards, counts, tags, search and statistics.
- **Relative dates** are written as placeholders in place of a date: `📅 {{date}}`,
  `📅 {{date-14d}}`, `🛫 {{date+1w}}` (days and weeks). `{{date}}` is the day the template is used
  for; for a task template that is the task's own date.
- **Text placeholders** in titles, notes and a list template's preamble follow the core Templates
  convention: `{{date}}`, `{{date:FORMAT}}`, `{{time}}`, `{{title}}` (the list's name), plus the
  offset form `{{date+3d:FORMAT}}`.
- **Save as template…** in the task menu saves a task with its subtasks; in the list menu it saves
  the whole list with its color, icon, preamble and tasks. Dates become placeholders, everything is
  saved open.
- **New task from a template**: type `/` and a name in the title of the "New task" dialog or in an
  "Add task" field, click the dialog's "Template" button, or run the command "New task from
  template…". In the dialog the template fills the fields and the subtasks, and everything can be
  changed before the task is created; nested subtasks and subtask notes are carried along unseen.
  In an "Add task" field the task is added at once.
- **New list from a template**: the name prompts of the sidebar's `+` and of the kanban "New list"
  column get a "Template" selector and, for templates with dates, a "Start" date. "New list" in the
  list suggestions keeps creating an empty list at once.
- **Open template…** command opens a template's file in the editor.

Not part of this change: a template editor inside the view, a `、` trigger for Chinese input
methods (the `/` key gives `、` in Chinese mode), month and year offsets, and inserting a list
template into an existing list.

## Capabilities

### New Capabilities

- `templates`: template files, placeholders, the template's day, saving tasks and lists as
  templates, template suggestions, new lists from a template, opening a template.

### Modified Capabilities

- `new-task-dialog`: new requirement "Templates in the dialog".
- `inline-add-row`: new requirement "Templates in the field".
- `task-rows`: "Task menu" offers "Save as template…".
- `task-lists`: new requirement "Template files are not lists"; "List menu" offers "Save as
  template…"; "Duplicate and new list files" allows starter content from a template.
- `settings`: new requirements "Template folder setting" and "Initial template folder".
- `commands`: two new commands in "Commands and their ids"; new requirement "New task from
  template command".

## Impact

- Requirements added: `[[openspec:templates#Template files]]`, `[[openspec:templates#Date
  placeholders]]`, `[[openspec:templates#Text placeholders]]`, `[[openspec:templates#The template's
  day]]`, `[[openspec:templates#Tasks made from a template]]`, `[[openspec:templates#Task templates
  hold one task]]`, `[[openspec:templates#Saving a task as a template]]`,
  `[[openspec:templates#Template suggestions]]`, `[[openspec:templates#Saving a list as a
  template]]`, `[[openspec:templates#New list from a template]]`, `[[openspec:templates#Opening a
  template]]`, `[[openspec:new-task-dialog#Templates in the dialog]]`,
  `[[openspec:inline-add-row#Templates in the field]]`, `[[openspec:task-lists#Template files are
  not lists]]`, `[[openspec:settings#Template folder setting]]`, `[[openspec:settings#Initial
  template folder]]`, `[[openspec:commands#New task from template command]]`.
- Requirements modified: `[[openspec:task-rows#Task menu]]`, `[[openspec:task-lists#List menu]]`,
  `[[openspec:task-lists#Duplicate and new list files]]`, `[[openspec:commands#Commands and their
  ids]]`.
- lat.md sections to add or update: a new "Template" concept in `data-model.md` (template file,
  template folder, placeholders, the template's day); `[[data-model#List#Task folder]]`;
  `[[task-lifecycle#Creating a task]]`; `[[settings#Settings]]` and `[[settings#Initial
  settings]]`; `[[view#Add task line]]`, `[[view#List input]]`, `[[view#Suggestion popups]]`,
  `[[view#Commands]]`.
- Decisions and constraints that bind the area (details in design.md):
  `[[decisions#Plain Markdown as the only data store]]`, `[[decisions#Read leniently, write
  canonically]]`, `[[decisions#Tasks plugin emoji syntax with inline fields]]`,
  `[[decisions#Freeze defaults on first launch]]`, `[[decisions#Settings never rewrite list
  files]]`, `[[decisions#New lists from the list input right away]]`, `[[decisions#List appearance
  in the frontmatter]]`, `[[decisions#Undo by file snapshots]]`, `[[decisions#A goal is a note in a
  goal folder]]`; `[[constraints#Vault files change outside the plugin]]`, `[[constraints#Tasks
  plugin task format]]`, `[[constraints#Input method editors]]`, `[[constraints#Portable file
  names]]`, `[[constraints#Touch devices and small screens]]`.
- Code (under `packages/plugin/`): `src/store.ts` (template folder, exclusion from lists, reading and writing templates),
  a new placeholder module under `src/parser/`, the "New task" dialog, the "Add task" field, the
  list name prompt, task and list menus, settings, commands, locales.
- Pull request #159 (branch `claude/v2-duplicate-task`, "Duplicate") also changes
  `[[openspec:task-rows#Task menu]]` and `[[openspec:commands#Commands and their ids]]`. These
  deltas are written against `v2` without it; whichever is merged second takes over the other's
  wording. Copies of task trees reuse the clipboard's `copyForClipboard`.
