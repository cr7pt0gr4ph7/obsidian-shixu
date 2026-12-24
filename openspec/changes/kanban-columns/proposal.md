> **Draft.** Worked out with the user on 2026-12-19 to 2026-12-22, after `task-statuses`, which it
> builds on. Proposal only; do not implement before the user says so.

## Why

The kanban layout of "All" has one column per list, so it is the list layout turned sideways. It
cannot show a workflow, and a single list has no board at all.

## What Changes

- The kanban layout gets a "Columns" choice in the header (on phones in the `⋯` menu):
  - **List** (today): "All", one column per list, "New list". Only in "All".
  - **Status**: To do / In progress / Waiting / Done, one column per status type. Failed tasks are
    in "Done"; tasks with an unknown box are in "To do". An "Other" column for the type Other is
    shown only while there are such tasks.
  - **Quadrant**: the four quadrants of the matrix.
- Dropping a card on another column changes that attribute: the list, the status (the first status
  of the column's type) or the important and urgent flags. A drop on "Done" completes and never
  fails.
- A single list gets the layout button too, with the columns Status and Quadrant.
- On a status board the "Done" column always shows completed tasks, newest first, 20 at a time with
  "Load more". The "Hide completed" control is hidden there.
- `+` in a column opens "New task" with that column's value preset.
- A drop on a row also reorders, if both tasks are in the same list.
- The layout and the columns are kept per list and for "All". With "Store list appearance in
  frontmatter" on, a list's choice is kept in its frontmatter, otherwise in the settings; the
  description of that setting says so. The choice of "All" is always in the settings. In the
  frontmatter it is written as the properties `layout` and `columns` as soon as the layout or the
  columns are switched; the property names can be changed like those of the icon and the color.
- Which layout a list marked as a project starts with is left to the change that adds projects.
- On phones the columns stack and cards cannot be dragged; the status is set from the menu.

Not part of this change: columns by date and by tag group (the user left them out), and the deferred
changes `custom-kanban-status-columns`, `custom-kanban-status-groups` and
`custom-kanban-status-drop-areas`.

## Open Questions

- One layout control for all sections: the week layout of "Schedule" is planned behind the same
  button.

## Capabilities

### Modified Capabilities

- `list-boards`: "Layout switch", "Kanban layout", "Single list", "Drag and drop in list boards".
- `main-view`: "Hide completed tasks" (not on a status board).
- `task-lists`: "List appearance in the frontmatter", "Writing the list appearance".
- `settings`: "Storing the list appearance".
- `mobile`: "Mobile overflow menu".

## Impact

- Requirements modified: [[openspec:list-boards#Layout switch]],
  [[openspec:list-boards#Kanban layout]], [[openspec:list-boards#Single list]],
  [[openspec:list-boards#Drag and drop in list boards]],
  [[openspec:main-view#Hide completed tasks]],
  [[openspec:task-lists#List appearance in the frontmatter]],
  [[openspec:settings#Storing the list appearance]].
- Decisions and constraints that bind the area:
  - [[decisions#List appearance in the frontmatter]]: only "Apply" writes to a list's frontmatter
    today; this change adds a second write, when the layout is switched, and amends the decision.
  - [[decisions#Settings never rewrite list files]]: turning the setting on or off moves no choice.
  - [[decisions#Group headers follow the row order]]: unchanged; group headers work inside columns.
  - [[constraints#Touch devices and small screens]]: no dragging on touch.
  - [[decisions#Two-row task rows by row width]]: applies to the new columns.
- lat.md sections touched: [[view#Section#List boards]], [[settings#Settings#View preferences]],
  [[data-model#List#List appearance]], [[view#Phone layout]], [[view#Header]].
- Code: `packages/plugin/src/view/boards/KanbanBoard.svelte`, `SingleListBoard.svelte`, `packages/plugin/src/view/task/dragDrop.ts`,
  the header, `packages/plugin/src/settings.ts`, the list appearance code in `packages/plugin/src/store.ts`, texts, styles.
