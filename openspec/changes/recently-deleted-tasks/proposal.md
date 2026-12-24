## Why

A deleted task is removed from its Markdown file for good. Undo brings it back only during the
running session and only within the last 30 steps; a batch action can delete dozens of tasks at
once. When the user notices the next day that a task is missing, the plugin cannot help, and
Obsidian's own tools (File recovery, the trash, Sync version history) only restore whole files of a
known name and time. Deleted tasks should be kept for a while and be restorable one by one.

## What Changes

- A new section "Recently deleted" in the sidebar group Tasks, with a count badge. It lists the
  tasks deleted in the plugin, grouped by the day of deletion: title, date, original list, number
  of subtasks and the days left until the entry expires.
- Each row has "Restore" (back to the end of its original list, with subtasks and note; the list is
  created again if it is gone; a subtask goes back under its parent if that still exists),
  "Restore to list" in its menu, and "Delete forever". The header has "Empty". Removing for good
  asks for confirmation and cannot be undone.
- Undoing a deletion works as today and also takes the task out of "Recently deleted". Restoring is
  an undo step of its own.
- Deleted tasks are kept in a readable Markdown file: one entry per task with the time, the list
  and the task's original lines in a code block. By default this is `deleted-tasks.md` in the
  plugin's own folder (`.obsidian/plugins/quiet-tasks/`); the new setting "Deleted tasks file" moves it,
  e.g. into the vault. The file is never shown as a list or a memo.
- The new setting "Keep deleted tasks" offers "7 days", "30 days" (default), "90 days", "∞" (kept
  until removed by hand; "永久" in Chinese) and "Off" (deleted at once, as today). Expired entries
  disappear from the section and are removed from the file with the plugin's next write to it.
- Both settings are in a new settings section "History".
- Not covered: tasks removed in the Markdown editor or by sync, and the tasks of a deleted list
  (the list file goes to Obsidian's trash as today; see the deferred change
  `keep-tasks-of-deleted-lists`).

## Capabilities

### New Capabilities

- `recently-deleted`: keeping deleted tasks, the deleted tasks file and its format, the retention
  period, the section "Recently deleted", restoring, removing for good, and undo.

### Modified Capabilities

- `task-lists`: "List discovery" excludes the deleted tasks file when it lies in the task folder.
- `memos`: "Memo files and categories" excludes the deleted tasks file when it lies in the memo folder.
- `main-view`: "Sections" gains "Recently deleted"; "Header" and "Header search and toggles"
  describe its header (title, "Empty", search box).
- `sidebar`: "Section entries and counts" and "Section counts" gain the entry and its badge.
- `commands`: "Section cycling" leaves "Recently deleted" out.
- `task-operations`: "Undo" covers restoring a deleted task and updates "Recently deleted".
- `settings`: new requirement "History settings".
- `mobile`: new requirement "Recently deleted on phones".

## Impact

- Code: `remove` and `batchDelete`, the undo stack and list discovery in `packages/task-store/src/store.ts`; a new
  module for reading and writing the deleted tasks file (through `app.vault.adapter`, because the
  default file lies in a hidden folder); a new section component, the sidebar entry and the header
  in `packages/plugin/src/view/`; settings defaults and the settings tab; `packages/i18n/src/locales/en.json` and `zh.json`.
- Users' files: one new file, by default outside the vault's notes. No list file is written
  differently.
- Sync and privacy: the default file is not synced by Obsidian Sync (it syncs only fixed files of a
  plugin folder), so "Recently deleted" is per device unless the user moves the file into the
  vault. Deleted tasks stay readable in that file for the retention period, and for longer in
  backups or version history that include it. Uninstalling the plugin removes the default file.
- lat.md sections to update: [[task-lifecycle#Deleting a task]], [[task-lifecycle#Batch actions]],
  [[task-lifecycle#Undo]], [[view#Section]], [[view#Sidebar]], [[view#Header]],
  [[view#Phone layout]], [[settings#Settings]], [[data-model#Task folder]],
  [[architecture#Task store]]; new sections for the deleted tasks file (Concept) and its decisions.
- Decisions and constraints that bind the area:
  - [[decisions#Plain Markdown as the only data store]]: says the only state besides the vault's
    Markdown files is `data.json`. The deleted tasks file is Markdown, but by default a second file
    in the plugin folder; the decision's text has to be amended (see design).
  - [[decisions#Undo by file snapshots]]: undo of a deletion and of a restore changes the deleted
    tasks file by entry, not by snapshot (see design).
  - [[decisions#Task identity from content]] and [[decisions#Text outside tasks stays in place]]:
    without stored ids or positions a restored task goes to the end of its list, and a subtask
    finds its parent by title.
  - [[decisions#Ignore own writes when syncing]]: writes to a deleted tasks file inside the task or
    memo folder count as the plugin's own writes.
  - [[decisions#Settings never rewrite list files]]: changing the path or the period writes no file.
  - [[constraints#Vault files change outside the plugin]]: the file is re-read before every use.
  - [[constraints#Trash follows Obsidian]]: unchanged; it binds deleted files, not deleted tasks.
  - [[constraints#Touch devices and small screens]]: row buttons are visible without hovering.
- Requirements added: [[openspec:recently-deleted#Keeping deleted tasks]],
  [[openspec:recently-deleted#Deleted tasks file]], [[openspec:recently-deleted#Retention period]],
  [[openspec:recently-deleted#Recently deleted section]],
  [[openspec:recently-deleted#Restoring a deleted task]],
  [[openspec:recently-deleted#Removing deleted tasks for good]],
  [[openspec:recently-deleted#Undoing deletions and restores]],
  [[openspec:recently-deleted#Deleted tasks file changed outside the plugin]],
  [[openspec:settings#History settings]], [[openspec:mobile#Recently deleted on phones]].
- Requirements modified: [[openspec:task-lists#List discovery]],
  [[openspec:memos#Memo files and categories]], [[openspec:main-view#Sections]],
  [[openspec:main-view#Header]], [[openspec:main-view#Header search and toggles]],
  [[openspec:sidebar#Section entries and counts]], [[openspec:sidebar#Section counts]],
  [[openspec:commands#Section cycling]], [[openspec:task-operations#Undo]].
