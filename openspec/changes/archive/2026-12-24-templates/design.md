## Context

Goals already live as notes in a folder of their own that is excluded from the lists
(`[[decisions#A goal is a note in a goal folder]]`, `[[openspec:task-lists#Goal notes are not
lists]]`, `[[openspec:settings#Goal folder setting]]`). Templates follow that pattern. The choices
marked "decided by the user" were made in the feature chat on 2026-12-21 to 2026-12-23.

## Decisions

### Templates are list-format files in a template folder

A template is a Markdown file in the list file format in a folder of its own, read with the list
parser. Nothing about templates is kept in `data.json` except the folder setting.

- motivated_by:: `[[decisions#Plain Markdown as the only data store]]` {weight: primary}
- motivated_by:: `[[decisions#A goal is a note in a goal folder]]` (same folder pattern)
- Rejected: reusing the folder of Obsidian's core Templates plugin. Its "Insert template" would
  list the plugin's templates, the plugin's pickers would list unrelated notes, and the folder can
  only be read through an undocumented API. A user can still point "Template folder" at a subfolder
  of it. Decided by the user.
- Rejected: a fixed subfolder of the task folder: no setting, but a fixed name.
- Rejected: templates in the settings file: not editable by hand, and synced as one blob.

### Task templates and list templates in two subfolders

Task templates and list templates are separate kinds in the subfolders `Tasks` and `Lists`; each
picker shows only its kind. Decided by the user.

- Rejected: one kind that can be used both ways. The "New task" dialog would list project
  skeletons.
- Consequence (bad): a list template cannot be inserted into an existing list.
- The subfolder names are saved on first launch like the folder defaults, so a later change of the
  interface language does not hide the templates.
- motivated_by:: `[[decisions#Freeze defaults on first launch]]`

### Relative dates as `{{date+3d}}` placeholders

A date in a template is written as a placeholder after the usual date marker. Decided by the user.

- Rejected: bare offsets (`📅 +3d`): shorter, but a second notation next to the text placeholders.
- Rejected: real dates plus an anchor date in the frontmatter: no new syntax, but "3 days after"
  cannot be read off the line and other tools show the template's tasks as overdue.
- Core Templates has `{{date}}`, `{{date:FORMAT}}`, `{{time}}`, `{{time:FORMAT}}` and `{{title}}`
  (case-insensitive) and no date arithmetic; the offset form is this plugin's extension. Verified
  against Obsidian 1.12's `app.js` (the function that fills in a template replaces
  `/{{(date|time)(?::(.*?))?}}/gi` and `{{title}}`).
- -contradicts:: `[[constraints#Tasks plugin task format]]` (strength: should). `📅 {{date}}` is
  not a date the Tasks plugin understands. Accepted because it only occurs in template files.
- motivated_by:: `[[decisions#Read leniently, write canonically]]`: spaces and letter case inside
  the braces are accepted; the plugin writes `{{date}}`, `{{date+Nd}}`, `{{date-Nd}}`.
- Only template files are filled in. In a list file `📅 {{date}}` stays what it already is: a
  placeholder kept as the value of the date (task-file-format "Template placeholders"), never
  replaced.

### The template's day is the task's date

For a task template the given day (dialog date, day of the card) becomes the date of the
template's task, and the subtasks move with it. So "Trip on the 24th" is planned by its own date,
not by a separate start date the user has to compute.

- Rejected: the given day is always `{{date}}`, even when the task says `{{date+3d}}`: the task
  would not land on the day the user picked or the card it was typed in.
- For list templates there is no task to anchor on; the prompt asks for a "Start" day.

### Placeholders are replaced when the task is created

The dialog shows `{{date}}` and `{{title}}` in the title and note as written and replaces them on
"Create task", because the date and the list can still change in the dialog.

- Rejected: replacing them when the template is picked: a later change of the date or the list
  would leave stale text.

### `/` opens the template suggestions

A title or "Add task" text that starts with `/` suggests task templates. Decided by the user.

- Rejected: suggesting templates for any typed prefix: a popup on ordinary titles, and Enter would
  pick a template instead of creating the task.
- With no matching template the text is an ordinary title, so paths like `/etc` still work.
- Constraint: `[[constraints#Input method editors]]`. In Chinese input mode the `/` key gives `、`;
  a second trigger for it is deferred by the user. The dialog's "Template" button and the command
  work with any input method.

### A list template's color and icon are read from its frontmatter

A list template always carries the list's color and icon in its frontmatter, and they are applied
to the new list even while "Store list appearance in frontmatter" is off (then into the settings).

- Tension with `[[decisions#List appearance in the frontmatter]]` (option `frontmatter-opt-in`):
  while the setting is off the plugin neither reads nor writes these properties in list files. A
  template file is not a list file, and the new list's file gets the lines only as a copy of the
  template's frontmatter; they are ignored there while the setting is off.

### Templates are managed as files

There is no template editor. "Open template…" opens the file; renaming and deleting happen in
Obsidian's file explorer.

- motivated_by:: `[[decisions#Plain Markdown as the only data store]]`
- Rejected: a "Templates" group in the sidebar that opens a template as a board: the drawer's date
  inputs cannot show placeholders; much larger.

### A task template holds one task

Only the first top-level task of the file is used, so the dialog can show it. Skeletons of several
tasks are list templates.

### Creating templates and lists is outside undo

Saving a template and creating a list from one create files, like creating a list, which
`[[decisions#Undo by file snapshots]]` keeps outside the history. Inserting a task from a template
changes list content and is an ordinary undo step.

## Constraints

- `[[constraints#Vault files change outside the plugin]]`: templates are read when offered, never
  cached across uses.
- `[[constraints#Portable file names]]`: template names are cleaned like list names.
- `[[constraints#Touch devices and small screens]]`: every way to pick a template works without a
  hover or a right mouse button (button, typed `/`, command, long-press menu).

## Risks

- A vault whose task folder contains the new template folder (task folder `/` or `Projects`) and
  already has lists under `Projects/Templates` loses those as lists after the update. Mitigation:
  name it in the release notes; the files are untouched and the folder is a setting.
- Template tasks are open task lines in the vault: vault-wide Tasks or Dataview queries show them
  unless the user excludes the template folder there.
- Quick-add parsing must leave `{{…}}` in a dialog title alone (no keyword inside the braces may
  be taken as a date or priority).
