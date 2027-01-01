## Why

The plugin changes many tasks at once or on its own: a batch action touches dozens of tasks, and
auto-postpone rewrites dates when the day changes. Undo covers the last steps of the running
session only. When a user notices the next day that a date is wrong or a task is in another list,
the plugin cannot say what happened. A log of the plugin's changes answers that, lets the most
common changes be reverted after a restart, and also answers "what did I do today?".

## What Changes

- A new section "Activity", opened with an icon button at the bottom of the sidebar, left of the gear. It lists what the plugin changed, newest
  first and grouped by day: "Completed "Send invoice"", "Auto-postponed 4 tasks to today", "Moved
  12 tasks to Work", "Deleted list "Old" (3 tasks)". Entries for several tasks can be expanded.
- "Activity" has two views: "Changes", the log, and "Recently deleted" (change `recently-deleted-tasks`). A switch in the
  header changes between them; "Recently deleted" has no entry of its own in the sidebar.
- Every change the plugin makes to tasks and lists is logged, including undo. Changes made in the
  editor or by sync, and changes to settings and memos, are not.
- Clicking a task in an entry opens it in the detail drawer, if a task with that title is still in
  the list. A deleted task's entry opens "Recently deleted".
- "Revert" on entries that changed a date, a status or a list sets the tasks back to their previous
  value, also after a restart. It only touches tasks that still have the value the change gave
  them and reports the rest. Reverting is itself an undo step and a log entry.
- Reverting an auto-postpone entry first asks to turn off "Move overdue tasks to today"; otherwise
  the tasks would be postponed again when the view opens next.
- The log is a readable Markdown file with a heading per day and a line per change. By default it
  is `activity-log.md` in the plugin's own folder; the new setting "Activity log file" moves it.
- The new setting "Keep activity log" offers "7 days", "30 days" (default), "90 days", "∞" and
  "Off". "Clear log" in the header empties the log.

## Capabilities

### New Capabilities

- `activity-log`: what is logged, the log file and its format, retention, the section "Activity",
  opening a task from an entry, reverting, and clearing the log.

### Modified Capabilities

- `main-view`: "Sections" gains "Activity"; "Header" and "Header search and toggles" describe its
  header (title, "Clear log", search box).
- `sidebar`: a new "Activity button" at the bottom, without a badge ("Section counts").
- `commands`: "Section cycling" leaves "Activity" out.
- `settings`: "History settings" gains "Keep activity log" and "Activity log file".

## Impact

- Builds on the change `recently-deleted-tasks`: the deltas for `main-view`, `sidebar`,
  `commands` and `settings` are written against the specs as they are after that change, so that one
  has to be archived first, and the two files share
  the code for a Markdown file in the plugin folder.
- Code: `pushUndo` and its callers in `packages/shared/task-store/src/store.ts` (every undoable action already passes through
  it with a label), `applyAutoPostpone`, `undo`, the list operations; a new module for the log
  file; a new section component, sidebar entry and header; settings; both locale files.
- Users' files: one new file, by default outside the vault's notes. No list file is written
  differently.
- Privacy and sync: the log repeats task titles, also of tasks that were deleted since, until the
  entries expire or the log is cleared; "Delete forever" in "Recently deleted" does not remove a
  task's title from the log. The default file is per device under Obsidian Sync.
- lat.md sections to update: [[task-lifecycle#Undo]], [[task-lifecycle#Rescheduling#Auto-postpone]],
  [[task-lifecycle#Batch actions]], [[view#Section]], [[view#Sidebar]], [[view#Header]],
  [[settings#Settings]], [[architecture#Task store]]; new sections for the activity log (Concept)
  and its decisions.
- Decisions and constraints that bind the area:
  - [[decisions#Undo by file snapshots]] rejected inverse operations per action. "Revert" is a
    limited form of exactly that, for three kinds of change (see design).
  - [[decisions#Task identity from content]]: without stored ids, opening and reverting find a
    task by list and title, and fail when either changed.
  - [[decisions#Auto-postpone overdue tasks]]: a reverted auto-postpone would be repeated; hence
    the dialog that turns the setting off.
  - [[decisions#Plain Markdown as the only data store]]: a second Markdown file in the plugin
    folder, as in `recently-deleted-tasks`.
  - [[decisions#Ignore own writes when syncing]], [[decisions#Settings never rewrite list files]]
    and [[constraints#Vault files change outside the plugin]] apply as for the deleted tasks file.
  - [[decisions#Count top-level tasks in statistics]]: the numbers in batch entries count the
    selected top-level tasks; auto-postpone counts subtasks too, as its notice does.
- Requirements added: [[openspec:activity-log#Logging changes]],
  [[openspec:activity-log#Activity log file]], [[openspec:activity-log#Log retention]],
  [[openspec:activity-log#Activity section]], [[openspec:activity-log#Views of Activity]],
  [[openspec:activity-log#Opening a task from the log]],
  [[openspec:activity-log#Reverting a logged change]],
  [[openspec:activity-log#Reverting automatic postponing]], [[openspec:activity-log#Clearing the log]].
- Requirements modified: [[openspec:main-view#Sections]], [[openspec:main-view#Header]],
  [[openspec:main-view#Header search and toggles]], [[openspec:sidebar#Section entries and counts]],
  [[openspec:sidebar#Section counts]], [[openspec:commands#Section cycling]],
  [[openspec:settings#History settings]].
