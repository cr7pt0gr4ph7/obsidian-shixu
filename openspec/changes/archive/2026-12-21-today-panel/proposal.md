## Why

The plugin is one large view in a main tab. While the user writes in a note, their tasks are out of
sight: looking at them means switching tabs, and the plugin shows nothing in Obsidian's status bar.
A compact panel that docks in a sidebar and a status bar item keep today's tasks in sight while
writing.

## What Changes

- **Today panel.** A second, compact view named "Today" that docks in a sidebar. It shows today's
  card of "My day" as a narrow list: the same tasks in the same order (overdue ones included), the
  day's progress line, and an "Add task" line with a list chip. Buttons switch between "Today only",
  "3 days" and "7 days"; the choice is the panel's own.
- **Rows.** The panel uses the task rows of the main view: the circle completes, a double-click
  renames, subtasks expand, a right-click or `⋯` opens the task menu. It has no batch mode, no
  dragging, no filters and none of the main view's keyboard shortcuts.
- **Details as a dialog.** A click on a row in the panel opens the task's details in a dialog over
  the note, with everything the detail drawer has. The main view is neither opened nor changed.
- **Opening.** A command "Open Today panel" and a right-click menu on the ribbon icon. The panel
  opens in the right sidebar, there is only one, and Obsidian's workspace remembers where the user
  put it.
- **In step.** The panel, the main view and the status bar item show every change at once, follow
  the sort mode, "Groups" and the chosen context, and move to the new day within a minute.
- **Status bar item (desktop).** `3/8 today · 14:30 Call Anna`: today's count and the next timed
  task, ` · 2 overdue` while tasks are overdue, `8/8 ✓` when all are done, hidden on a day without
  tasks. A setting turns it off; a dropdown setting chooses whether a click opens the Today panel
  (default) or "My day".
- **Phones.** No status bar. The panel opens in Obsidian's right drawer; rows, the "Add task" line
  and the details dialog behave as they do on touch devices.
- **Main view in a narrow pane.** The header and the sidebar of the main view already follow the
  view's width. Now its boards and the detail drawer do too, so a main view dragged into a sidebar
  looks as it does on a phone instead of keeping desktop boards.

Not part of this change: a popover above the status bar item (change `status-bar-today-popover`,
deferred), a "single list" mode of the panel, dragging tasks in the panel, the focus timer's own
status bar item (a second item beside this one), and task lists embedded in notes, which will reuse
the row host this change introduces.

Already in place on `v2`, and relied on here: the plugin loads the lists when Obsidian starts, runs
automatic postponing then and on a new day whether or not a view is open
([[decisions#Day rollover in the plugin]]), and the "Add task" line with its list chip
(capability `inline-add-row`).

## Capabilities

### New Capabilities

- `today-panel`: the compact "Today" view: opening it, its cards, progress, rows, details, adding
  tasks, staying up to date, and phones.
- `status-bar`: the status bar item with today's progress, the next timed task and overdue tasks,
  its updates and its click.

### Modified Capabilities

- `main-view`: "Opening the view" names the Today panel as a separate view and adds the ribbon menu.
- `mobile`: "Phone layout" makes the boards and the detail drawer follow the view's width.
- `task-detail`: adds "Details dialog".
- `settings`: adds "Today panel and status bar settings".

## Impact

- Requirements added: [[openspec:today-panel#Opening the Today panel]],
  [[openspec:today-panel#Today panel content]], [[openspec:today-panel#Today panel progress]],
  [[openspec:today-panel#Task rows in the Today panel]],
  [[openspec:today-panel#Task details from the panel]],
  [[openspec:today-panel#Adding tasks in the Today panel]],
  [[openspec:today-panel#Today panel stays up to date]], [[openspec:today-panel#Today panel on phones]],
  [[openspec:status-bar#Today's progress in the status bar]],
  [[openspec:status-bar#Next timed task in the status bar]],
  [[openspec:status-bar#Overdue tasks in the status bar]],
  [[openspec:status-bar#Status bar item stays up to date]],
  [[openspec:status-bar#Clicking the status bar item]], [[openspec:task-detail#Details dialog]],
  [[openspec:settings#Today panel and status bar settings]].
- Requirements modified: [[openspec:main-view#Opening the view]], [[openspec:mobile#Phone layout]].
- Requirements that stay as they are and that the change relies on:
  [[openspec:planning-boards#Tasks on a day]], [[openspec:planning-boards#Day progress]],
  [[openspec:main-view#Day rollover]], [[openspec:task-rows#Row content]],
  [[openspec:task-rows#Task menu]], [[openspec:inline-add-row#Add task line]],
  [[openspec:inline-add-row#List chip]], [[openspec:contexts#Chosen context narrows every board]],
  [[openspec:contexts#Counts in a chosen context]].
- Decisions that bind the area: [[decisions#One view with sections]] (amended: the Today panel is a
  second view type without filters, undo or a sidebar of its own),
  [[decisions#Header and sidebar switch separately]] (extended to the boards and the drawer),
  [[decisions#Two-row task rows by row width]], [[decisions#Cheap setup per task row]],
  [[decisions#Menu button for every context menu]], [[decisions#Day rollover in the plugin]],
  [[decisions#Counts follow the chosen context]], [[decisions#Changeable list chip on day cards]],
  [[decisions#Svelte components for the view]].
- Constraints: [[constraints#Touch devices and small screens]] (no status bar, sidebars are
  drawers, no dragging), [[constraints#Obsidian keymap runs first]] (Escape and Ctrl/Cmd+Enter in
  the details dialog), [[constraints#Vault files change outside the plugin]].
- lat.md sections touched: [[view#Quiet Tasks view]], [[view#Phone layout]], [[view#Task row]],
  [[view#Detail drawer]], [[architecture#Plugin entry]], [[architecture#View]],
  [[settings#Settings]]; new sections for the Today panel and the status bar item in `view.md`.
- Code: `src/main.ts` (view type, command, ribbon menu, status bar item), `src/view/view.ts` and
  `src/view/context.svelte.ts` (row host split), `src/view/task/` (rows, detail), the day helpers in
  `src/view/boards/days.ts`, `src/styles/_breakpoints.scss` and the phone rules, `src/settings.ts`,
  `src/settings-view.ts`, `src/locales/`.
