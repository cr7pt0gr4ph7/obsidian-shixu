## Why

Every new task goes through the "New task" dialog: `N` or a `+` button opens it, the user types,
confirms, and the dialog closes. For a quick thought on a list that is one step too many, and for
several tasks in a row the user has to find the "Keep open" toggle first. An "Add task" line inside
each card lets the user type a task where it belongs and keep typing.

## What Changes

- List sections of "All", the single list, kanban list columns and the day cards of "My day" and
  "My week" get a muted "+ Add task" line after their open tasks. It is plain text until used, so
  a board with many cards does not show many input fields.
- A click, a tap or Shift+`N` turns the line into a text field in place. The text is read with
  quick-add parsing and the recognized values are shown as chips under the field.
- Enter (also Ctrl/Cmd+Enter) adds the task with the card's defaults (its list or its day, and the
  active tag) and keeps the field open and focused for the next task. Shift+Enter (also
  Ctrl/Cmd+Shift+Enter) adds the task as done.
- Alt+Enter or an expand button in the field opens the full "New task" dialog with the text and the
  card's defaults carried over.
- Escape closes the field and discards the text. Clicking elsewhere closes an empty field; text is
  kept as a draft and never added silently.
- On day cards a chip in the field shows the list the task goes to (the list used for the previous
  new task). Clicking it opens the list suggestions.
- On phones the line is always shown; the field has a send button, since there is no Shift key to
  rely on.
- `N` and all `+` buttons keep opening the "New task" dialog, unchanged.

Not part of this change: the row on matrix quadrants, "Unscheduled", recurring columns and the day
stream of "My month" (see the change `inline-add-row-more-boards`), an offer to create several
tasks from pasted lines, and the quick-add field of the planned today panel, which will reuse this
control.

## Capabilities

### New Capabilities

- `inline-add-row`: the "Add task" line in cards and columns: where it is shown, the field, its
  keys, defaults, live preview, the list chip, handing over to the dialog, focus and scroll after
  adding, input method editors and phones.

### Modified Capabilities

- `main-view`: "Keyboard shortcuts" gains Shift+`N`.

## Impact

- Requirements added: [[openspec:inline-add-row#Add task line]],
  [[openspec:inline-add-row#Opening the field]], [[openspec:inline-add-row#Adding a task]],
  [[openspec:inline-add-row#Adding a task as done]], [[openspec:inline-add-row#Defaults from the card]],
  [[openspec:inline-add-row#List chip]], [[openspec:inline-add-row#Live preview in the field]],
  [[openspec:inline-add-row#Handing over to the dialog]], [[openspec:inline-add-row#Leaving the field]],
  [[openspec:inline-add-row#Focus and scroll after adding]],
  [[openspec:inline-add-row#Input method editors in the field]],
  [[openspec:inline-add-row#Add task line on phones]].
- Requirement modified: [[openspec:main-view#Keyboard shortcuts]].
- Requirements that stay as they are and that the row relies on:
  [[openspec:new-task-dialog#Opening the dialog]] (`+` and `N` still open the dialog),
  [[openspec:new-task-dialog#Presets from the context]] (the remembered list),
  [[openspec:quick-add-parsing#Live preview]] (the same chips),
  [[openspec:task-operations#Adding a task]] (appended to the end of the list).
- lat.md sections touched: [[task-lifecycle#Creating a task]] (a fourth way to create a task),
  [[task-lifecycle#Creating a task#Context defaults]], [[view#Keyboard]],
  [[view#Keyboard#Shortcut tooltips]], [[view#Phone layout]], and a new section for the row in
  `view.md`.
- Decisions and constraints that bind the area:
  - [[constraints#Input method editors]]: Enter and Escape of a composition must not add a task or
    close the field.
  - [[constraints#Obsidian keymap runs first]]: Ctrl/Cmd+Enter is bound to an Obsidian command, so
    the view has to claim it and Ctrl/Cmd+Shift+Enter while the field has focus.
  - [[constraints#Touch devices and small screens]]: no hover, no Shift key, and the on-screen
    keyboard covers the lower half of the view.
  - [[decisions#Shortcuts named in tooltips]]: the line and the field's buttons name their keys.
  - [[decisions#Menu button for every context menu]]: day cards have no `⋯` because `+` is the
    visible "New task" of their menu; this holds because `+` stays.
  - [[decisions#Cheap setup per task row]] and [[decisions#First paint before all rows]]: the line
    at rest is one static element per card with no listeners of its own.
  - [[decisions#Group headers follow the row order]]: the line sits after the last row, whatever
    group that row is in.
- Code: a new component for the row next to `src/view/SectionAdd.svelte`, reusing
  `src/view/controls/SmartPreview.svelte` and the list suggestions; `ListBoard`, `SingleListBoard`,
  `KanbanBoard`, `DayBoard` and `WeekBoard`; the defaults of `openContextAddModal` shared with the
  row; an initial title for `AddTaskModal`; `src/view/keyboard.ts` for Shift+`N`; the rules parked
  in `src/styles/unused/_quick-add-bar.scss`.
- No file format change and no new setting.
