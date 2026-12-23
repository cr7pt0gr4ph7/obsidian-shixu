## Why

A drop often did something else than its place suggested. On the left half of a row "Insert as top-level task" was shown on
every board, though in "Recurring", "Waiting for" and on the shelf nothing happened. Many obvious targets took nothing: "All day" in
"Schedule", a tag, a goal card, "My day" in the sidebar. A subtask was refused on days and quadrants, a dropped completed task
stayed on its old day, dragging a favorite changed the order of "My lists", and a task could vanish behind a
filter without a word.

## What Changes

- A drop on the left half of a row does what the card around it stands for, and the hint names it: set the quadrant's
  priority, the column's repeat rule (saying what it replaces), the person, the day, or shelve. Kanban column "All": the
  task goes before that row in that row's list.
- New drop targets: the columns of "Recurring", the cards of "Waiting for", the shelf, goal cards, "All day / no time" in
  "Schedule", the day headings of the timeline, and the tags and "My day" in the sidebar.
- A subtask dropped on a day, an hour, a quadrant or another of these cards becomes a top-level task.
- An hour of "Schedule" works like one of the timeline: length and minutes stay, the task leaves the shelf.
- A completed task dropped on another day is completed on that day and appears there; later days are refused with a notice.
- "My favorites" have an order of their own, changed by dragging.
- A notice when a change hides a task behind the search, a filter, the context or "Hide completed", and one when a drag
  switches the sorting to "Manual". The end of a kanban column shows a landing line.
- Task lines dropped from a note become tasks at that place; a task dropped on a note inserts a link to it.

Every drop takes a batch selection and is one undo step. Dragging on touch devices is not part of this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-rows`: "Dragging tasks", "Drop indicators", "Drop area hints", "Dragging a batch selection" change.
- `task-operations`: new requirements "Drops that set what a card stands for", "Dropping a completed task on a day", "Notice of the switch to manual sorting"; "Manual order within a day", "Manual order of subtasks", "Making a task a subtask by drag and drop", "Dragging a batch selection" change.
- `matrix-board`: "Changing priority by drag and drop" changes.
- `recurring-board`: "Dragging in Recurring" changes.
- `waiting-for`: "Dragging in Waiting for" changes.
- `planning-boards`: "Month reports and drops", "Schedule interactions", "Timeline drops", "Day cards", "Shelf in the board layout", "Shelved tasks card" change.
- `list-boards`: "Kanban layout", "Drag and drop in list boards" change.
- `sidebar`: new requirements "Reordering favorites", "Dropping tasks on tags and My day"; "My favorites" changes.
- `task-lists`: "Pinning to favorites" changes.
- `goals`: new requirement "Dropping tasks on a goal card"; "Next tasks of a goal" changes.
- `main-view`: new requirement "Notice when a change hides a task".
- `task-clipboard`: new requirement "Dropping text on the view".
- `obsidian-links`: new requirement "Dropping a task on a note".

## Impact

- Code: `src/view/task/dragDrop.ts` is split: `dragBase.ts`, `dropZone.ts`, `cardDrops.ts` and `splitRow.ts` next to it, plus
  `textDrop.ts`; `src/view/rail/railDrag.ts`, `src/view/hiddenNotice.ts`, `src/noteDrop.ts`; the store's drops; the boards.
- Decisions: [[decisions#A drop does what its card stands for]], [[decisions#A completed task dropped on a day is completed
  that day]], [[decisions#A notice only for tasks that a filter hides]].
- Not changed: [[openspec:task-rows#Dragging a batch selection]] still ends batch mode after a drop on the sidebar.
