## Why

Obsidian's Bases and the Dataview plugin show files in tables and cards, but they see the
properties of a file, not the task lines inside it. A user cannot build a dashboard of their lists
("open tasks, progress, next due date, last activity") without the Tasks plugin or DataviewJS code.
If the plugin keeps a few figures about each list in the list file's frontmatter, a Bases view over
the task folder becomes such a dashboard with no code.

Writing computed values into the user's files is in tension with recorded decisions (no file
changes without a user action, settings never rewrite files). So the feature is opt-in, and the
figures are chosen and written so that the plugin never writes a file on its own.

## What Changes

- A new toggle "Write list figures to frontmatter" under Settings → "Markdown fields", off by
  default. While it is off, the plugin writes no such properties.
- While it is on, every save the plugin makes of a list file also sets five properties in that
  file's frontmatter:

  ```yaml
  tasks-open: 5
  tasks-done: 12
  tasks-progress: 71
  tasks-next-due: 2026-12-22
  tasks-last-done: 2026-12-18
  ```

  They count top-level tasks, as the list rows on the Statistics page do. Progress is
  done / (open + done) over all tasks in the file.
- The figures change only when tasks change, never because a day passes. There is no overdue count
  and no "days left"; a Bases formula (`note["tasks-next-due"] < today()`) shows whether a list is overdue
  without any file being written.
- The plugin writes the figures only as part of a save it makes anyway (a task change, undo,
  applying a list appearance, automatic postponing). It never writes a file on load, at midnight,
  when a setting changes or after a change from outside the plugin. After the user edits tasks by
  hand in the Markdown editor, that list's figures are outdated until its next change in the plugin
  or until the user runs "Update list figures".
- The property names are fixed and share the prefix `tasks-`, which marks properties the plugin
  computes: a value edited by hand is overwritten. The plugin never reads them.
- Turning the toggle on asks whether to write the figures to all lists now; turning it off asks
  whether to remove them from all lists. Both actions are also buttons under the toggle, and
  "Update list figures" is a command. They change only the figure lines of each file.
- A command and a button "Create list dashboard" write a ready-made `.base` file (a table of all
  lists and cards of the lists with open tasks) to a path the user confirms. An existing file is
  never overwritten.
- Undo is unchanged for the user: the figures are part of the same file write as the task change,
  so undoing it restores the figures as well. There are no extra undo steps.

Not part of this change: refreshing the figures after edits made outside the plugin (see the open
change `refresh-list-figures-after-edits`), and the names of stored list properties from other
changes (project flag, deadline, default date and tags), which are decided there. This change only
reserves the prefix `tasks-` for computed properties.

## Capabilities

### New Capabilities

- `list-figures`: the computed properties of a list file (names, types, meaning), when and how the
  plugin writes them, updating and removing them in all lists, and the ready-made Bases dashboard.

### Modified Capabilities

- `task-file-format`: "List file layout" keeps the frontmatter unchanged except for the appearance
  properties and, now, the list figures.
- `settings`: "Storing the list appearance" is now followed by the new requirement "List figures
  setting" (the toggle and its buttons), which comes before "Set creation date on new tasks".
- `task-operations`: "Undo access and scope" names updating and removing the figures in all lists
  as not undoable.

## Impact

- Code: the list file writer and frontmatter helpers in `src/store.ts` (`setFrontmatterProps`,
  `persist`, a new figure computation), the "Markdown fields" section of the settings tab
  (`src/settings-view.ts`), settings defaults (`src/settings.ts`), commands (`src/main.ts`), texts
  in `src/locales/en.json` and `src/locales/zh.json`.
- Tests: store tests and file change fixtures for the written files; settings tests.
- Users' files: none change until the user turns the toggle on. Then a list file gains five
  frontmatter lines when the plugin next saves it, or at once if the user confirms "write to all
  lists".
- Docs: `README.md` gains a section on the figures, the dashboard and a Dataview example.
- lat.md sections touched: [[lat.md/settings#Settings and language#Settings]] (new subsection for
  the toggle), [[lat.md/architecture#Architecture#Task store]] and
  [[lat.md/architecture#Architecture#Task store#List file codec]],
  [[lat.md/task-lifecycle#Task lifecycle#Undo]], [[lat.md/testing#Testing#File change fixtures]],
  and a new `Decision` section "Computed list figures in the frontmatter".
- Decisions that bind the area: [[lat.md/decisions#Decisions#Settings never rewrite list files]]
  (needs a recorded exception for the two confirmed bulk actions),
  [[lat.md/decisions#Decisions#List appearance in the frontmatter]] (its line-level edits are
  reused; "no file changes without a user action" is kept),
  [[lat.md/decisions#Decisions#Ignore own writes when syncing]],
  [[lat.md/decisions#Decisions#Undo by file snapshots]],
  [[lat.md/decisions#Decisions#Text outside tasks stays in place]],
  [[lat.md/decisions#Decisions#Read leniently, write canonically]],
  [[lat.md/decisions#Decisions#Plain Markdown as the only data store]].
- Constraint: [[lat.md/constraints#Constraints#Vault files change outside the plugin]].
- Requirements added: [[openspec:list-figures#List figures]],
  [[openspec:list-figures#Writing the list figures]],
  [[openspec:list-figures#Figures in all lists]], [[openspec:list-figures#List dashboard]],
  [[openspec:settings#List figures setting]].
- Requirements modified: [[openspec:task-file-format#List file layout]],
  [[openspec:settings#Storing the list appearance]],
  [[openspec:task-operations#Undo access and scope]].
