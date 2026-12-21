## Why

Tasks are reordered and moved between lists, days and quadrants with the mouse only: drag and drop,
"Move to list" and the batch action "Move to". The keyboard can select, complete and undo, but not
move. On phones, where dragging is off, a task cannot be reordered at all. And tasks cannot leave or
enter the plugin except by editing the list files: there is no way to copy a task into a note, or to
take task lines from a note onto a board.

## What Changes

- **Move with the keyboard.** Alt+↑ and Alt+↓ move the selected task one place up or down in its
  card, like moving a line in an editor. In list boards this changes the order in the file, in the
  day cards of "My day" and "My week" the `[order::n]` numbers. The move does what a drop on the
  neighbouring row does, so it switches the sort mode to "Manual". At the edge of a card a fresh key
  press moves the task to the neighbouring day or list. Subtasks move among their siblings. In batch
  mode the selected tasks move as one block and batch mode stays on. Boards without a manual order
  ("Recurring", "My month", "Schedule") show a notice instead.
- **In "Matrix" the same keys set the priority.** Alt+↓ moves the selected task to the next
  quadrant (Ⅰ, Ⅱ, Ⅲ, Ⅳ) and Alt+↑ to the previous one, one quadrant per key press.
- **A run of keyboard moves is one undo step**, so holding the key does not use up the history.
- **Cut, copy and paste.** Ctrl/Cmd+C copies and Ctrl/Cmd+X cuts the selected task or the batch
  selection; Ctrl/Cmd+V pastes after the selected task, in that task's card. Pasting into a day card
  sets the date, into a matrix quadrant the priority, into a list the list, as a drop there does.
  In "Schedule" a paste sets the shown day and, after a task in an hour slot, that hour.
- **A cut changes nothing until it is pasted.** The cut rows are dimmed; the paste moves the tasks
  with everything they have. Escape or a new copy cancels the cut.
- **A copy is a new task.** It keeps the title, tags, dates, time, repeat rule, priority, note,
  subtasks and completion. It does not keep the block id, the postponed counter, the manual order
  and the created date.
- **The clipboard holds Markdown task lines** in the list file format. Pasted into a note they are
  real task lines. Task lines with a checkbox copied from a note are added to a board as they are.
  Other text is not turned into tasks by this change.
- **Menu entries and buttons** for users who do not know the keys: "Move up", "Move down", "Cut",
  "Copy" and "Paste" in the task menu, "Cut" and "Copy" in the batch bar, "Paste" in the menus of lists, day cards, the days of "My month" and matrix
  quadrants and in the phone's `⋯` menu. Day cards, the days of "My month" and quadrants get a `⋯`
  button for their menu, which they did not have. In the desktop app the menu entries name their keys. On phones these
  entries are the only way to use the feature, and "Move up" / "Move down" are the first way to
  reorder tasks there.
- **Escape** gets one more layer: it cancels a pending cut before it leaves batch mode.
- Alt+↑ and Alt+↓ no longer change the selection (today they select like `↑` and `↓`).

- **Commands** "Move selected task up", "Move selected task down", "Cut selected tasks", "Copy
  selected tasks" and "Paste tasks", without default hotkeys. They were left to the change for hotkey
  commands at first; that change was merged first, so the user had them added here.

Not part of this change: default hotkeys for these commands, turning pasted plain text into tasks through a
preview (the change for pasting many tasks), Tab and Shift+Tab for subtask depth, and a "Duplicate"
entry (copy, then paste with the task still selected, already gives a duplicate right after it).

## Capabilities

### New Capabilities

- `task-clipboard`: cutting, copying and pasting tasks: the keys and when the browser keeps them,
  the text put on the clipboard, the pending cut, where pasted tasks land and what the card sets,
  what a copy keeps, task lines pasted from outside, the controls, and clipboard failures.

### Modified Capabilities

- `task-operations`: new requirements for moving tasks with the keyboard (within a card, across
  cards, subtasks, batch selection, undo of a run of moves).
- `task-rows`: "Task menu" gains "Move up", "Move down", "Cut", "Copy" and "Paste"; "Task menu of a
  batch selection" gains "Cut" and "Copy".
- `main-view`: "Keyboard shortcuts" names the new keys and limits `↑`/`↓` to presses without Alt;
  "Escape key" gains the pending cut; "Menu buttons for context menus" gives day cards, the days of
  "My month" and quadrants a `⋯` button.
- `matrix-board`: a new requirement for changing the priority with Alt+↑/↓.
- `task-lists`: "List menu" gains "Paste".
- `commands`: new requirement "Clipboard and keyboard move commands"; "Commands and their ids" gains
  five ids and "Task commands in batch mode" the batch forms of the new task commands.

## Impact

- Requirements added: [[openspec:task-clipboard#Copying tasks]],
  [[openspec:task-clipboard#Clipboard text of tasks]], [[openspec:task-clipboard#Cutting tasks]],
  [[openspec:task-clipboard#Pasting cut tasks]], [[openspec:task-clipboard#Pasting copied tasks]],
  [[openspec:task-clipboard#Paste target]], [[openspec:task-clipboard#Paste position]],
  [[openspec:task-clipboard#Pasting task lines from outside]],
  [[openspec:task-clipboard#Browser clipboard keys kept]],
  [[openspec:task-clipboard#Clipboard controls]], [[openspec:task-clipboard#Clipboard failures]],
  [[openspec:task-operations#Moving tasks with the keyboard]],
  [[openspec:task-operations#Keyboard moves across cards]],
  [[openspec:task-operations#Keyboard moves of subtasks]],
  [[openspec:task-operations#Keyboard moves of a batch selection]],
  [[openspec:task-operations#Undo of keyboard moves]],
  [[openspec:matrix-board#Changing priority with the keyboard]].
- Requirements modified: [[openspec:task-rows#Task menu]],
  [[openspec:task-rows#Task menu of a batch selection]],
  [[openspec:main-view#Keyboard shortcuts]], [[openspec:main-view#Escape key]],
  [[openspec:main-view#Menu buttons for context menus]], [[openspec:task-lists#List menu]].
- Requirements that stay as they are and that this change relies on:
  [[openspec:task-operations#Manual order within lists]],
  [[openspec:task-operations#Manual order within a day]],
  [[openspec:task-operations#Manual order of subtasks]],
  [[openspec:task-operations#Moving tasks between lists]],
  [[openspec:task-operations#Postponed counter on rescheduling]],
  [[openspec:task-operations#Batch actions]] (cut and copy end batch mode as its actions do),
  [[openspec:task-operations#Undo]], [[openspec:matrix-board#Changing priority by drag and drop]],
  [[openspec:planning-boards#Schedule interactions]] (a paste sets the hour as a drop on a slot does),
  [[openspec:main-view#Context defaults for new tasks]] (where a paste goes with nothing selected),
  [[openspec:task-file-format#Writing task lines]] and
  [[openspec:task-file-format#Block ids at the end of task lines]].
- lat.md sections touched: [[task-lifecycle#Moving and reordering]],
  [[task-lifecycle#Batch actions]], [[task-lifecycle#Undo]], [[view#Keyboard]],
  [[view#Keyboard#Shortcut tooltips]], [[view#Task row]], [[view#Menu button]],
  [[view#Section#Matrix]], [[view#Phone layout]], and a new section
  for the clipboard in `task-lifecycle.md`.
- Decisions and constraints that bind the area:
  - [[constraints#Obsidian keymap runs first]]: Alt+↑/↓ may be bound to a command by the user, so
    the view claims them through its scope.
  - [[constraints#Input method editors]]: no key of a composition moves, cuts, copies or pastes.
  - [[constraints#Touch devices and small screens]]: no keys and no dragging on phones, so every
    action needs a menu entry.
  - [[constraints#Vault files change outside the plugin]]: a pending cut can lose its tasks.
  - [[decisions#Task identity from content]]: the ids a pending cut holds are in memory only.
  - [[decisions#Undo by file snapshots]]: a run of moves keeps its first snapshot.
  - [[decisions#Group headers follow the row order]]: a moved or pasted task can split a group.
  - [[decisions#Plain Markdown as the only data store]] and [[decisions#Next occurrence as a new copy]]:
    the clipboard holds task lines; a copy, like a next occurrence, gets no block id.
  - [[decisions#Shortcuts named in tooltips]] and [[decisions#Menu button for every context menu]]:
    the batch bar buttons name their keys; day cards, the days of "My month" and quadrants get a `⋯`
    button because their menu gains "Paste".
- Code: `src/view/keyboard.ts` and the view's scope in `src/view/view.ts`; clipboard event listeners
  on the view; a new module for the clipboard next to `src/view/task/batchSelect.ts`; the task menu
  in `src/view/task/row.ts`, `BatchBar.svelte`, the list menus and the mobile `⋯` menu; `TaskStore`
  gets block moves, pasting parsed tasks and an undo step that can be extended; `serializeTask` gets
  the reduced form for the clipboard; English and Chinese texts; the settings' help text for keys.
- No file format change and no new setting.
