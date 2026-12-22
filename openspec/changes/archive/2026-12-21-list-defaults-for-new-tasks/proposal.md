## Why

Every task of some lists needs the same tag or the same kind of date: each task in "Errands" gets
`#out`, each task in "Inbox" is for today. Today the user types these for every new task, because a
new task only takes values from where it was created (a day card, a quadrant, the active tag). A
list should be able to say what a new task in it starts with, and say so in its own file, where the
list's other properties already live.

## What Changes

- A list can have a **default date** and **default tags** for new tasks. They are kept in two
  properties of the list file's frontmatter, `default-date` and `default-tags` by default:

  ```yaml
  ---
  icon: shopping-cart
  color: teal
  default-date: today
  default-tags: [out, errand]
  ---
  # Errands
  ```

- The default date is relative, never a calendar date: `today`, `tomorrow`, `in N days` or a
  weekday name such as `monday` (the coming Monday). Other values are ignored.
- The dialog that edits a list's icon and color gets a section "New tasks" with the two fields:
  date pills "None", "Today", "Tomorrow", "In 2 days", "Next Monday" and a tags input with tag
  suggestions. "Apply" writes them into the list file; "None" or an empty tags input removes the
  property.
- "Apply" writes only the properties the user changed in the dialog. Adding a default tag no longer
  writes an automatically assigned color or icon into the file.
- The defaults are always kept in the list file, also while "Store list appearance in frontmatter"
  is off. That toggle keeps deciding only where the icon and color live.
- The "New task" dialog shows the chosen list's defaults in its date and tags fields, where the
  user can change or remove them. Switching the list replaces defaults the user has not touched.
- Order of precedence for a new task: what the user typed in the title, then the place it was
  created (a day card, the selected day, a schedule slot, "Unscheduled"), then the list's default
  date. Tags from all sources are combined.
- Tasks added without the dialog's fields (the "Add task" line of cards and columns, and the planned
  pasting of many tasks) get the list's defaults by the same order.
- Subtasks, tasks moved into the list, the next occurrence of a repeating task, imported tasks and
  lines written in the file by hand are not changed by the defaults.
- The names of the two properties are configurable under Settings → "Markdown settings" → "Field
  names" → "List properties", next to the icon and color property names.
- Tasks added from the "Add task" line of a card or column get the list's defaults like any task
  added without the dialog; a day card's date wins over the default date.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-lists`: new requirements "List defaults in the frontmatter", "Writing the list defaults"
  and "List defaults in the list dialog"; "List appearance dialog" and "Writing the list
  appearance" write only what the user changed.
- `settings`: "Markdown field settings" and "List property names" gain the two property names;
  "Storing the list appearance" states that it does not cover the list defaults.
- `task-file-format`: "List file layout" also lets the plugin write the two default properties.
- `new-task-dialog`: "Presets from the context" includes the list's defaults; the new requirement
  "List defaults in the dialog" covers switching the list.
- `task-operations`: "Adding a task" applies the list's defaults to tasks added without the
  dialog; the new requirement "List defaults apply to new top-level tasks only".
- `inline-add-row`: "Defaults from the card" includes the list's defaults.

## Impact

- Users' files: a list file gains `default-date:` / `default-tags:` lines only when the user applies
  a default in the dialog (or writes them by hand). No file changes on update.
- Code: frontmatter reading and line editing, `setListAppearance` and `addTask` in `src/store.ts`;
  `src/view/modals/ListAppearance.svelte` and `AddTask.svelte`; the settings defaults and the
  "Markdown settings" section (`src/settings.ts`, `src/settings-view.ts`); both locale files.
- Other planned changes: "Project header for a list" renames the dialog to "Details" and adds its
  own section and properties; this change does not rename the dialog and can land before or after
  it. "Automation rules" covers "a task with `#work` goes to the list Work"; rules that pick the
  list of a new task run first, then the defaults of that list apply once. The "Add task" line
  (inline add row) and "Paste many tasks" call the same add operation and need no rule of their own.
- lat.md sections to update: [[data-model#List#List appearance]], [[data-model#List#List file]],
  [[task-lifecycle#Creating a task#Context defaults]], [[settings#Settings#List property names]],
  [[settings#Settings#Storing the list appearance]], and a new section for the list defaults under
  [[data-model#List]].
- Decisions that bind the area: [[decisions#List appearance in the frontmatter]] (line-level
  edits, one configurable name per property, opt-in toggle; this change narrows the toggle to icon
  and color and refines "Apply" to changed properties only), [[decisions#Settings never rewrite list files]],
  [[decisions#Plain Markdown as the only data store]], [[decisions#Ignore own writes when syncing]],
  [[decisions#Read leniently, write canonically]]. Constraint: [[constraints#Obsidian tag syntax]].
- Requirements added: [[openspec:task-lists#List defaults in the frontmatter]],
  [[openspec:task-lists#Writing the list defaults]],
  [[openspec:task-lists#List defaults in the list dialog]],
  [[openspec:new-task-dialog#List defaults in the dialog]],
  [[openspec:task-operations#List defaults apply to new top-level tasks only]].
- Requirements modified: [[openspec:task-lists#List appearance dialog]],
  [[openspec:task-lists#Writing the list appearance]],
  [[openspec:settings#Markdown field settings]], [[openspec:settings#List property names]],
  [[openspec:settings#Storing the list appearance]],
  [[openspec:task-file-format#List file layout]],
  [[openspec:new-task-dialog#Presets from the context]],
  [[openspec:task-operations#Adding a task]], [[openspec:inline-add-row#Defaults from the card]].
