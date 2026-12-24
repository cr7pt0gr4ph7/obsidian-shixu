## Why

The kanban layout of "All" has one column per list, so it is the list layout turned sideways. It
cannot show a workflow, and a single list has no board at all.

## What Changes

- The header gets one layout button that every section with several layouts uses; the week layout
  of "Schedule" will use it too. It shows the current layout; a click goes to the next one.
- "All" and every list get three layouts: **List**, **Board** (kanban) and **Matrix**. The Matrix
  layout shows the Eisenhower matrix as the "Matrix" section does, of all lists or of the shown list
  only.
- In the List and the Board layout a grouping button next to the layout button switches between:
  - **By list** (today): one section or column per list; the Board of "All" has "All" and "New
    list". A list's board shows its own column only.
  - **By status**: To do / In progress / Waiting / Done, one group per status type, as columns on
    the board and as collapsible sections in the List layout. Failed tasks are in "Done"; tasks
    with an unknown box are in "To do". An "Other" group for the type Other is shown only while
    there are such tasks.
  Each layout remembers its own grouping. The Matrix layout has no grouping button.
- Holding a mode button of the header (layout, grouping, sort) for half a second, a long press on
  touch and a right-click show a menu of its modes; a click cycles.
- Dropping a card on another group changes that attribute: the list or the status (the first
  status of the group's type). A drop on "Done" completes and never fails.
- Grouped by status, the "Done" group always shows completed tasks, newest first, 20 at a time with
  "Load more". The "Hide completed" control is hidden there.
- `+` in a group opens "New task" with that group's value preset.
- A drop on a row also reorders, if both tasks are in the same list.
- The layout and the groupings are kept per list and for "All". With "Store list appearance in
  frontmatter" on, a list's choice is kept in its frontmatter, otherwise in the settings; the
  description of that setting says so. The choice of "All" is always in the settings. In the
  frontmatter it is written as the properties `layout`, `list-group-by` and `board-group-by` as
  soon as the layout or a grouping is switched; the property names can be changed like those of
  the icon and the color.
- Which layout a list marked as a project starts with is left to the change that adds projects.
- On phones the columns stack and cards cannot be dragged; the status is set from the menu. The
  `⋯` menu offers the layouts and the groupings.

Not part of this change: columns by date and by tag group (the user left them out), and the deferred
changes `custom-kanban-status-columns`, `custom-kanban-status-groups` and
`custom-kanban-status-drop-areas`.

## Capabilities

### Modified Capabilities

- `list-boards`: "Layout switch", "Kanban layout", "Single list", "Drag and drop in list boards";
  new "Grouping choice", "Status groups", "Matrix layout", "Storing layout and grouping".
- `main-view`: "Hide completed tasks" (not when grouped by status), "Shortcuts in tooltips"; new
  "Header mode menus".
- `task-lists`: the layout and the grouping in the frontmatter.
- `settings`: "Storing the list appearance", the layout property names.
- `commands`: "Switch to the next layout".
- `mobile`: the layouts and groupings in the `⋯` menu.

## Impact

- Requirements modified: [[openspec:list-boards#Layout switch]],
  [[openspec:list-boards#Kanban layout]], [[openspec:list-boards#Single list]],
  [[openspec:list-boards#Drag and drop in list boards]],
  [[openspec:main-view#Hide completed tasks]],
  [[openspec:task-lists#List appearance in the frontmatter]],
  [[openspec:settings#Storing the list appearance]], [[openspec:main-view#Shortcuts in tooltips]],
  [[openspec:commands#View commands]], [[openspec:mobile#Mobile overflow menu]].
- Decisions and constraints that bind the area:
  - [[decisions#List appearance in the frontmatter]]: only "Apply" writes to a list's frontmatter
    today; this change adds a second write, when the layout is switched, and amends the decision.
  - [[decisions#Settings never rewrite list files]]: turning the setting on or off moves no choice.
  - [[decisions#Group headers follow the row order]]: unchanged; group headers work inside columns.
  - [[constraints#Touch devices and small screens]]: no dragging on touch.
  - [[decisions#Two-row task rows by row width]]: applies to the new columns.
- lat.md sections touched: [[view#Section#List boards]], [[settings#Settings#View preferences]],
  [[data-model#List#List appearance]], [[view#Phone layout]], [[view#Header]].
- Code: `packages/plugin/src/view/boards/KanbanBoard.svelte`, `ColumnBoard.svelte`, `QuadrantBoard.svelte`, `SingleListBoard.svelte`, `packages/plugin/src/view/task/dragDrop.ts`,
  the header, `packages/plugin/src/settings.ts`, the list appearance code in `packages/plugin/src/store.ts`, texts, styles.
