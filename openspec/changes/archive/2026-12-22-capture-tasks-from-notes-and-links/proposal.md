## Why

A task can only be created from the Quiet Tasks view or with "Quick add task", which opens an empty dialog.
Tasks often start in a note, though: a line in meeting notes, a paragraph of a project page, a list of
to-dos someone pasted. Today the user copies the text, opens the dialog, pastes it and loses the way
back to where it came from. Outside Obsidian there is no way at all to capture into the vault: phone
shortcuts, launchers and browser bookmarklets have nothing to call.

## What Changes

- **"Add to Quiet Tasks"** in the editor's context menu and as a command: the selected text, or the current
  line, opens the "New task" dialog prefilled. A selected checkbox line keeps its attributes, and a
  checked one is preset to "Create as done". A selection of two or more list items asks for a list
  with the list picker and adds one task per item at once.
- Every task captured from a note gets a **source link** back to it, a link of the new link type
  `source`: `↪️[[Meeting notes#Agenda]]` with "Use emoji shorthands" on, `[source::[[Meeting notes#Agenda]]]`
  otherwise. It is shown with a vertically flipped `redo-2` icon, like the other links of a task.
- **"Replace selection with link"**: an option of the dialog, remembered between uses. The new task
  gets a block id and the selection in the note becomes a link to it, `[[Tasks/Work#^qx-k3m9q2|Pay rent]]`.
- **"Add task about this note"** in the file menu and as a command: the dialog opens with a source
  link to the note.
- **`obsidian://quiet-tasks` links** open a section, a list, a task or a tag filter, or add a task from
  quick-add text, for phone shortcuts, launchers and bookmarklets. A link always shows the prefilled
  dialog unless the user turns on "Add tasks from links without asking". The first link that adds a
  task asks whether to.
- A new settings page **"Dialogs"** lists the one-time dialogs, what was answered and whether each is
  shown again.

The quick-add parser still recognizes dates inside wikilinks (`[[Plan 12/9 review]]`). That is fixed
in a separate change and is not part of this one.

## Capabilities

### New Capabilities

- `task-capture`: creating tasks from the text of a note and from a note as a whole, the source link
  and replacing the selection with a link to the new task.
- `obsidian-links`: the `obsidian://quiet-tasks` link action, its parameters, adding with or without the
  dialog, and the first-use confirmation.

### Modified Capabilities

- `task-links`: "Link types" (the type `source`), "Links in a task line" (the `↪️` and `[source::…]` forms).
- `task-file-format`: "Block ids written on request" (also for "Replace selection with link").
- `new-task-dialog`: "Opening the dialog" (from notes and links).
- `commands`: "Commands and their ids", "Command availability" (two capture commands).
- `settings`: "General settings" (the "Dialogs" entry); new "Capture settings" and "Dialogs page".

## Impact

- Code: `src/main.ts` (commands, `editor-menu` and `file-menu` events,
  `registerObsidianProtocolHandler`), `src/commands.ts`, `src/links.ts` (link types), `src/store.ts`
  (reading and writing the `source` field, block ids), `src/view/modals/AddTask.svelte` (source link
  row, "Replace selection with link", "Create as done" preset), the list picker, `src/settings.ts` and
  `src/settings-view.ts`, `src/locales/*.json`, a new module for capture and one for the link handler.
- Users' files: list files get `↪️[[…]]` or `[source::[[…]]]` on captured tasks, and `^qx-…` block ids
  on tasks created with "Replace selection with link". Notes get a link in place of the selection,
  only when that option is on.
- lat.md sections this touches: [[lat.md/task-lifecycle#Task lifecycle#Creating a task]],
  [[lat.md/data-model#Data model#Link]], [[lat.md/api#Plugin API#Task reference]],
  [[lat.md/api#Plugin API#Opening from a script]], [[lat.md/view#The Quiet Tasks view#Commands]],
  [[lat.md/settings#Settings and language#Settings]].
- Decisions and constraints that bind the area:
  - [[lat.md/decisions#Decisions#Block ids only on request]] and [[lat.md/decisions#Decisions#Task identity from content]]:
    block ids appear only where something links to the task; this change adds a second such case.
  - [[lat.md/decisions#Decisions#Task references by block id or title]]: the link that replaces a
    selection uses the same `List#^id` form as API references.
  - [[lat.md/decisions#Decisions#Links among the subtasks]]: source links are links and follow the same placement rules.
  - [[lat.md/decisions#Decisions#Plain Markdown as the only data store]]: the source link is an ordinary wikilink in the task line.
  - [[lat.md/decisions#Decisions#Commands are available only where they act]].
  - [[lat.md/constraints#Constraints#Vault files change outside the plugin]], [[lat.md/constraints#Constraints#Block id syntax]],
    [[lat.md/constraints#Constraints#Wikilink target syntax]], [[lat.md/constraints#Constraints#Hotkeys are stored per command id]],
    [[lat.md/constraints#Constraints#Obsidian notices are short-lived]], [[lat.md/constraints#Constraints#Plugin settings sync as one file]],
    [[lat.md/constraints#Constraints#Touch devices and small screens]].
- Requirements added: [[openspec:task-capture#Add to Quiet Tasks]], [[openspec:task-capture#Text taken from the note]],
  [[openspec:task-capture#Several list items]], [[openspec:task-capture#Source link]],
  [[openspec:task-capture#Replace selection with link]], [[openspec:task-capture#Add task about this note]],
  [[openspec:task-capture#Not offered in list files]], [[openspec:task-capture#Capture on phones]],
  [[openspec:obsidian-links#Link action]], [[openspec:obsidian-links#Opening from a link]],
  [[openspec:obsidian-links#Adding from a link]], [[openspec:obsidian-links#Adding without asking]],
  [[openspec:obsidian-links#First link that adds a task]], [[openspec:obsidian-links#Text from links]],
  [[openspec:settings#Capture settings]], [[openspec:settings#Dialogs page]].
- Requirements modified: [[openspec:task-links#Link types]], [[openspec:task-links#Links in a task line]],
  [[openspec:task-file-format#Block ids written on request]], [[openspec:new-task-dialog#Opening the dialog]],
  [[openspec:commands#Commands and their ids]], [[openspec:commands#Command availability]],
  [[openspec:settings#General settings]].
- Related ideas, not part of this change: "Open tasks from links" (clicking `[[List#^id]]` opens the task
  in the drawer) is the way back from a replaced selection; "Paste many tasks at once" may later give
  "Several list items" a preview.
