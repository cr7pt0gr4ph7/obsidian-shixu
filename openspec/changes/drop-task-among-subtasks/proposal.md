---
status: deferred
---
## Why

Inside an expanded task, away from the task's own line, a dragged subtask always lands between two of
the shown subtasks, at the top, or after the last one (task-rows "Drop indicators"). A top-level task
dragged into the same place is refused: nothing is marked and a drop does nothing (scenario
"Top-level task among subtasks"). Drag and drop therefore has no way to turn a task into a subtask of
another task; the user has to cut the line in the note, or create the subtask anew.

A drop between subtasks already says where the task would go, so it could make the dragged task a
subtask of that parent at that position. This proposal records that; it is open and nothing in it
is decided.

## What Changes

- A top-level task dragged among the shown subtasks of an expanded task, outside the task's own
  line, shows the same line as a dragged subtask (before the subtask below the pointer, or below the
  last one), and the two halves of a subtask's line work the same way.
- Dropping it there makes it a subtask of that task at the marked position, with its own subtasks,
  note and attributes, also when the parent is in another list. The parent is expanded, as for a
  moved subtask. The move is undone in one step.
- The task SHALL NOT be dropped among its own subtasks (unchanged), and the drop on a task row's own
  line keeps its current meaning for top-level tasks (reordering, moving to a list or a day).
- Scenario "Top-level task among subtasks" in task-rows "Drop indicators" changes from "nothing is
  marked" to the new placement; task-operations "Manual order of subtasks" gets a sentence and a
  scenario for top-level tasks.

## Open questions

- **Attributes that only top-level tasks use:** the day order `[order::n]`, `shelved`, the date that
  puts it into "My day". Keep them on the subtask (they come back if it becomes a top-level task
  again), or drop them, or ask?
- **Repeating tasks:** should a task with a repeat rule be refused, or keep the rule as a subtask?
- **Accidental drops:** an expanded task in a list is a large area; turning a task into a subtask is
  a bigger change than reordering. Is the drop line enough, or does it need a notice ("Moved under
  …") with undo, or a modifier key?
- **Collapsed tasks:** whether a drop on a collapsed task's line should also nest the task (it
  currently reorders or moves it), or stay as it is.
- **Counts:** the task stops being counted in sidebar badges, card counts and statistics, which
  count top-level tasks only; whether that needs any hint.

## Impact

- `src/view/task/dragDrop.ts` (`subtaskArea`, `subtaskDropTarget`) and the drop tests in
  `test/ui/task-rows.test.ts` and `test/ui/task-operations.test.ts`.
- `TaskStore.moveSubtask` in `src/store.ts` already moves a task under another parent; it may need
  to clear top-level attributes depending on the answer above.
- Specs: task-rows "Drop indicators", task-operations "Manual order of subtasks".
- `lat.md/decisions.md` ("One drop mark, on the innermost target") and `lat.md/task-lifecycle.md`
  ("Moving and reordering").
