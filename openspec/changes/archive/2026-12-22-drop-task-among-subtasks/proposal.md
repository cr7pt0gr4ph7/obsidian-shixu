## Why

Inside an expanded task, away from the task's own line, a dragged subtask always lands between two of
the shown subtasks, at the top, or after the last one (task-rows "Drop indicators"). A top-level task
dragged into the same place is refused: nothing is marked and a drop does nothing (scenario
"Top-level task among subtasks"). Drag and drop therefore has no way to turn a task into a subtask of
another task; the user has to cut the line in the note, or create the subtask anew.

A drop between subtasks already says where the task would go, so it could make the dragged task a
subtask of that parent at that position.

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

## Decisions on the former open questions

- **Attributes that only top-level tasks use** (day order, shelf, date): kept on the subtask, as for a
  subtask moved by drag and drop; they take effect again if it becomes a top-level task again.
- **Repeating tasks:** not refused; the subtask keeps its repeat rule.
- **Accidental drops:** the drop line is enough; the move is one undo step.
- **Collapsed tasks:** a drop on the right half of a collapsed task's line nests the task, see the
  change `drop-area-hints` (task-operations "Making a task a subtask by drag and drop").
- **Counts:** no hint; the task is counted as a subtask from then on, like any other.

## Impact

- `src/view/task/dragDrop.ts` (`subtaskArea`, `subtaskDropTarget`) and the drop tests in
  `test/ui/task-rows.test.ts` and `test/ui/task-operations.test.ts`.
- `TaskStore.moveSubtask` and `TaskStore.batchMoveSubtasks` in `src/store.ts` take top-level tasks too.
- Specs: task-rows "Drop indicators" and "Dragging a batch selection", task-operations "Manual order of
  subtasks" and the new "Dropping a task among subtasks".
- `lat.md/decisions.md` ("One drop mark, on the innermost target") and `lat.md/task-lifecycle.md`
  ("Moving and reordering").
